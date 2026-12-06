#!/usr/bin/env python3
"""Generate placeholder PNG images for all new questions."""
import json
import os
from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(SCRIPT_DIR, '..', 'src', 'data', 'questions.json')
OUTPUT_DIR = os.path.join(SCRIPT_DIR, '..', 'generated-images')

# Colors for different options
COLORS = {
    1: (74, 144, 226),   # Blue
    2: (80, 200, 120),   # Green
    3: (178, 102, 255),  # Purple (mystery)
}

RARITY_COLORS = {
    'common': (200, 200, 200),
    'uncommon': (100, 200, 100),
    'rare': (100, 150, 255),
    'legendary': (255, 200, 50),
}

with open(DATA_PATH) as f:
    data = json.load(f)

# Existing slugs that already have images on S3
EXISTING_SLUGS = {
    'choose_your_bed', 'choose_your_gaming_setup', 'choose_your_closet',
    'choose_your_window_view', 'choose_your_ceiling', 'choose_your_pet_corner',
    'choose_your_chocolate', 'choose_your_ice_cream', 'choose_your_cake',
    'choose_your_candy_shop', 'choose_your_donut', 'choose_your_milkshake',
    'choose_your_lollipop', 'choose_your_gummy_bears',
    'choose_your_supercar', 'choose_your_off-road', 'choose_your_vintage_car',
    'choose_your_electric_car', 'choose_your_motorcycle', 'choose_your_garage',
    'choose_your_car_color',
    'choose_your_puppy', 'choose_your_kitten', 'choose_your_exotic_pet',
    'choose_your_fish_tank', 'choose_your_pet_bed', 'choose_your_pet_outfit',
    'choose_your_horse', 'choose_your_bunny', 'choose_your_pet_pool',
    'choose_your_pet_food',
    'choose_your_robot', 'choose_your_robot_pet', 'choose_your_robot_vehicle',
    'choose_your_robot_home', 'choose_your_robot_power', 'choose_your_robot_friend',
    'choose_your_robot_upgrade', 'choose_your_robot_mission',
    'choose_your_school', 'choose_your_backpack', 'choose_your_lunch',
    'choose_your_teacher', 'choose_your_playground', 'choose_your_school_bus',
    'choose_your_locker',
    'choose_your_spaceship', 'choose_your_planet', 'choose_your_space_suit',
    'choose_your_alien_friend',
    'choose_your_superpower', 'choose_your_secret_base', 'choose_your_sidekick',
    'choose_your_weapon',
    'choose_your_treehouse', 'choose_your_slide', 'choose_your_secret_room',
    'choose_your_bridge', 'choose_your_treehouse_kitchen',
    'choose_your_island', 'choose_your_hotel_room', 'choose_your_pool',
    'choose_your_theme_park', 'choose_your_airplane_seat', 'choose_your_cruise_ship',
    'choose_your_beach', 'choose_your_ski_resort', 'choose_your_safari',
    'choose_your_road_trip', 'choose_your_train_ride', 'choose_your_camping',
}

count = 0
for q in data['questions']:
    if q['slug'] in EXISTING_SLUGS:
        continue

    folder = os.path.join(OUTPUT_DIR, q['slug'])
    os.makedirs(folder, exist_ok=True)

    prompt_text = q['prompt'].replace('CHOOSE YOUR ', '')

    for opt in q['options']:
        img = Image.new('RGB', (512, 512), COLORS[opt['id']])
        draw = ImageDraw.Draw(img)

        # Draw rarity border
        border_color = RARITY_COLORS.get(opt['rarity'], (200, 200, 200))
        for i in range(8):
            draw.rectangle([i, i, 511-i, 511-i], outline=border_color)

        # Draw text
        try:
            font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 36)
            small_font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 24)
        except:
            font = ImageFont.load_default()
            small_font = font

        # Title
        bbox = draw.textbbox((0, 0), prompt_text, font=font)
        tw = bbox[2] - bbox[0]
        draw.text(((512-tw)//2, 180), prompt_text, fill='white', font=font)

        # Option label
        label = opt['label']
        bbox2 = draw.textbbox((0, 0), label, font=small_font)
        tw2 = bbox2[2] - bbox2[0]
        draw.text(((512-tw2)//2, 240), label, fill='white', font=small_font)

        # Rarity badge
        rarity = opt['rarity'].upper()
        bbox3 = draw.textbbox((0, 0), rarity, font=small_font)
        tw3 = bbox3[2] - bbox3[0]
        draw.text(((512-tw3)//2, 300), rarity, fill=border_color, font=small_font)

        filename = f"{opt['id']}.png"
        img.save(os.path.join(folder, filename), 'PNG')

    count += 1

print(f"Generated placeholder images for {count} new questions")
print(f"Output: {OUTPUT_DIR}")
print(f"\nTo upload to S3:")
print(f"  aws s3 sync {OUTPUT_DIR}/ s3://gport/dreampick-tv/images/ --region eu-central-1")
