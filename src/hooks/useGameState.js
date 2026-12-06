import { useState, useCallback, useRef, useEffect } from 'react';
import { shuffleArray, determineRarity, getStarsForRarity } from '../utils/helpers';
import { addCollectedItem, markGameComplete, loadProgress } from '../utils/storage';
import { getDailyQuestion, recordDailyPlayed } from '../utils/daily';
import { preloadImages, questionImagePaths } from '../utils/preload';
import { levelComplete } from '../grownups/core';
import gameData from '../data/questions.json';

const QUESTIONS_PER_GAME = 10;
const SUBSCRIBE_INTERVAL = 4;

export function useGameState() {
  const [screen, setScreen] = useState('home');
  const [currentCategory, setCurrentCategory] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedCard, setSelectedCard] = useState(null);
  const [phase, setPhase] = useState('choosing'); // choosing | countdown | reveal | reward
  const [showSubscribe, setShowSubscribe] = useState(false);
  const [sessionItems, setSessionItems] = useState([]);
  const [streak, setStreak] = useState(0);
  const [dreamEnergy, setDreamEnergy] = useState(0);
  const [sessionStars, setSessionStars] = useState(0);
  const [lastReward, setLastReward] = useState(null);
  // Pass-and-play (2 players answer the same question)
  const [players, setPlayers] = useState(1);
  const [turn, setTurn] = useState(1);
  const [firstPick, setFirstPick] = useState(null);
  const [duoResults, setDuoResults] = useState([]);
  const questionsAnswered = useRef(0);
  // Games drawn ahead of time (per category) so the first question's images can be preloaded
  const preparedGames = useRef(new Map());
  // ?shots only (window.__dp.reveal(card, true)): keep the reveal on screen instead of moving on to the reward
  const holdReveal = useRef(false);

  const categories = gameData.categories;
  const dailyQuestion = getDailyQuestion(gameData.questions);

  const prepareGame = useCallback((categoryId) => {
    const prepared = preparedGames.current;
    if (!prepared.has(categoryId)) {
      let pool;
      if (categoryId === 'daily') {
        pool = [getDailyQuestion(gameData.questions)];
      } else if (categoryId === 'random_mix') {
        pool = shuffleArray(gameData.questions);
      } else {
        pool = shuffleArray(gameData.questions.filter(q => q.categoryId === categoryId));
      }
      prepared.set(categoryId, pool.slice(0, Math.min(QUESTIONS_PER_GAME, pool.length)));
    }
    return prepared.get(categoryId);
  }, []);

  /** Draw the category's next game now and preload its first question's images. */
  const preloadFirstQuestion = useCallback((categoryId) => {
    preloadImages(questionImagePaths(prepareGame(categoryId)[0]));
  }, [prepareGame]);

  const setHoldReveal = useCallback((on) => { holdReveal.current = !!on; }, []);

  const startGame = useCallback((categoryId, playerCount = 1) => {
    holdReveal.current = false;
    const selected = prepareGame(categoryId);
    preparedGames.current.delete(categoryId); // next round gets a fresh shuffle
    setQuestions(selected);
    setCurrentIndex(0);
    setCurrentCategory(categoryId);
    setSelectedCard(null);
    setPhase('choosing');
    setSessionItems([]);
    setStreak(0);
    setDreamEnergy(0);
    setSessionStars(0);
    setShowSubscribe(false);
    setLastReward(null);
    setPlayers(categoryId === 'daily' ? 1 : playerCount);
    setTurn(1);
    setFirstPick(null);
    setDuoResults([]);
    questionsAnswered.current = 0;
    setScreen('game');
  }, [prepareGame]);

  const selectCard = useCallback((cardIndex) => {
    if (phase !== 'choosing') return;
    if (players === 2 && turn === 1) {
      setFirstPick(cardIndex);
      setPhase('pass');
      return;
    }
    setSelectedCard(cardIndex);
    setPhase('countdown');
  }, [phase, players, turn]);

  const passToPlayer2 = useCallback(() => {
    setTurn(2);
    setPhase('choosing');
  }, []);

  const onCountdownComplete = useCallback(() => {
    setPhase('reveal');
  }, []);

  const collectReward = useCallback(() => {
    if (holdReveal.current) return;
    const question = questions[currentIndex];
    if (!question) return;

    const isMysteryPick = selectedCard === 2;
    const rarity = isMysteryPick ?
      (Math.random() < 0.4 ? 'rare' : Math.random() < 0.15 ? 'legendary' : 'uncommon') :
      determineRarity();
    const stars = getStarsForRarity(rarity);
    const isBonus = Math.random() < 0.15;
    const totalStars = isBonus ? stars * 2 : stars;

    const item = {
      id: `${question.id}_${selectedCard}_${Date.now()}`,
      questionId: question.id,
      prompt: question.prompt,
      image: question.options[selectedCard].image,
      rarity,
      stars: totalStars,
      isLucky: isMysteryPick,
      isBonus,
      categoryId: question.categoryId,
    };

    if (players === 2) {
      const options = question.options;
      setDuoResults(prev => [...prev, {
        questionId: question.id,
        prompt: question.prompt,
        p1: firstPick,
        p2: selectedCard,
        p1Image: options[firstPick].image,
        p2Image: options[selectedCard].image,
      }]);
    }

    setLastReward(item);
    setSessionItems(prev => [...prev, item]);
    setSessionStars(prev => prev + totalStars);
    setStreak(prev => prev + 1);
    setDreamEnergy(prev => Math.min(prev + (isMysteryPick ? 20 : 10), 100));
    addCollectedItem(item);

    setPhase('reward');
  }, [questions, currentIndex, selectedCard, players, firstPick]);

  const finishGame = useCallback(() => {
    const { totalGamesPlayed } = markGameComplete(streak);
    const daily = currentCategory === 'daily';
    if (daily) recordDailyPlayed();
    // Level complete: Learning question / Parent checkpoint (core) before the end screen; never in Daily Pick
    setPhase('done');
    setLastReward(null);
    levelComplete({ daily, roundNumber: totalGamesPlayed, show: () => setScreen('end') });
  }, [streak, currentCategory]);

  const nextQuestion = useCallback(() => {
    questionsAnswered.current += 1;

    if (questionsAnswered.current % SUBSCRIBE_INTERVAL === 0 &&
        questionsAnswered.current < questions.length) {
      setShowSubscribe(true);
      return;
    }

    if (currentIndex + 1 >= questions.length) {
      finishGame();
      return;
    }

    setCurrentIndex(prev => prev + 1);
    setSelectedCard(null);
    setPhase('choosing');
    setLastReward(null);
    setTurn(1);
    setFirstPick(null);
  }, [currentIndex, questions.length, finishGame]);

  const dismissSubscribe = useCallback(() => {
    setShowSubscribe(false);
    if (currentIndex + 1 >= questions.length) {
      finishGame();
      return;
    }
    setCurrentIndex(prev => prev + 1);
    setSelectedCard(null);
    setPhase('choosing');
    setLastReward(null);
    setTurn(1);
    setFirstPick(null);
  }, [currentIndex, questions.length, finishGame]);

  const goHome = useCallback(() => {
    setScreen('home');
  }, []);

  /** ?shots only (window.__dp): an end screen with `count` collected items from `categoryId`, no game played. */
  const showEndForShots = useCallback((categoryId = 'random_mix', count = 6) => {
    const pool = prepareGame(categoryId);
    preparedGames.current.delete(categoryId);
    const rarities = ['legendary', 'rare', 'uncommon', 'common', 'rare', 'uncommon', 'common', 'legendary', 'common', 'uncommon'];
    const items = pool.slice(0, count).map((q, i) => {
      const rarity = rarities[i % rarities.length];
      const card = i % q.options.length;
      return {
        id: `${q.id}_${card}_shot${i}`,
        questionId: q.id,
        prompt: q.prompt,
        image: q.options[card].image,
        rarity,
        stars: getStarsForRarity(rarity),
        isLucky: card === 2,
        isBonus: false,
        categoryId: q.categoryId,
      };
    });
    setQuestions(pool);
    setCurrentCategory(categoryId);
    setPlayers(1);
    setDuoResults([]);
    setSessionItems(items);
    setSessionStars(items.reduce((n, it) => n + it.stars, 0));
    setStreak(items.length);
    setDreamEnergy(Math.min(100, items.length * 15));
    setShowSubscribe(false);
    setPhase('done');
    setScreen('end');
  }, [prepareGame]);

  // Warm the cache for the upcoming question while the current one is played
  const upcomingQuestion = questions[currentIndex + 1];
  useEffect(() => {
    preloadImages(questionImagePaths(upcomingQuestion));
  }, [upcomingQuestion]);

  const currentQuestion = questions[currentIndex] || null;
  const progress = loadProgress();

  return {
    screen,
    categories,
    dailyQuestion,
    currentCategory,
    currentQuestion,
    currentIndex,
    totalQuestions: questions.length,
    selectedCard,
    phase,
    showSubscribe,
    sessionItems,
    streak,
    dreamEnergy,
    sessionStars,
    lastReward,
    players,
    turn,
    duoResults,
    progress,
    startGame,
    preloadFirstQuestion,
    selectCard,
    passToPlayer2,
    onCountdownComplete,
    collectReward,
    nextQuestion,
    dismissSubscribe,
    goHome,
    showEndForShots,
    setHoldReveal,
  };
}
