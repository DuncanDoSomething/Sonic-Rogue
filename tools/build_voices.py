"""Alle stemmen van de game, en de geluiden uit Sonic Advance 2 en 3 die Duncan op de luisterpagina koos (16 december 2026).

Gebruik: python tools/build_voices.py "<map 'Sonic rogue sprites'>/sound" [naam ...]   (met namen: alleen die)
Nodig: numpy en ffmpeg. Alles wordt even hard gemaakt (de rips verschillen onderling een factor twee).

Bronnen: Sonic Advance 3 English Voices (The Sounds Resource), "Sonic Sounds Complete" van Mr Lange (Advance 2 en 3). Wat welk nummer is
staat in de decompilaties: github.com/SAT-R/sa2 (include/constants/sa2/songs.h) en SAT-R/sa3 (include/constants/songs.h).
"""
import os, shutil, subprocess, sys
import numpy as np

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'audio')
FF = shutil.which('ffmpeg') or 'C:/ffmpeg/bin/ffmpeg.exe'
CV, A3V, NV = 'character voice/', 'character voice/Advance 3 English/', 'narrator voice/'
SH, RO = CV + 'Shadow voice/', CV + 'Rouge voice/'
A2 = 'sound effects/Sonic Advance 2/SA2_%d.wav'
A3 = 'sound effects/Sonic advance 3 sound effects/Sonic Advance 3/SA3_%d.wav'
A1 = 'sound effects/Sonic Advance/SA_%d.wav'

VOICES = {
    'sonicalright': CV + 'SonicAlright.wav', 'sonicyeah': CV + 'SonicYeah.wav', 'tailsalright': CV + 'TailsAlright.wav', 'tailsyeah': CV + 'TailsYeah.wav',
    'knucklesalright': CV + 'KnucklesAlright.wav', 'knucklescool': CV + 'KnucklesCool.wav', 'creamalright': CV + 'CreamAlright.wav', 'creamyeah': CV + 'CreamYeah.wav',
    'amywohoo': CV + 'AmyWohoo.wav', 'amyyeah': CV + 'AmyYeah.wav', 'eggmanow': CV + 'EggmanOw.wav',
    'shadowhah': SH + 'HAH.wav', 'shadowhmph': SH + 'hmph.wav', 'shadowhuh': SH + 'smug huh.wav', 'shadowlaugh': SH + 'devious laugh.wav',
    'shadowsweat': SH + 'didnt even break a sweat.wav', 'shadowult': SH + 'ill show you my ultimate power.wav',
    'sonicult': CV + 'sonic here i come(ult).wav', 'tailsult': CV + 'tails okay time to fly(ult).wav', 'knucklesult': CV + 'knuckles bring it on(ult).wav',
    'amyult': CV + 'amy here we go(ult).wav', 'creamult': CV + 'cream lets do it(ult).wav',
    'tailsbosswin': CV + 'tails i must be getting stronger(boss win).wav', 'amybosswin': CV + 'amy losers(boss win).wav', 'creambosswin': CV + 'cream i won(boss win).wav',
    'eggmanlaugh': CV + 'eggman laugh.wav', 'eggmantake': CV + 'eggman take this.wav', 'eggmanhows': CV + "eggman how's this.wav", 'eggmandefeat': CV + 'eggman it cant be(defeat).wav',
    **{f'call_{n.lower()}': NV + f'{n} Call (2).wav' for n in ('Sonic', 'Tails', 'Knuckles', 'Cream', 'Amy')},
    # nieuw: iemand gaat KO
    'ko_sonic': A3V + 'Sonic/Woah.wav', 'ko_tails': A3V + 'Tails/Aaahh.wav', 'ko_knuckles': A3V + 'Knuckles/Ugh.wav', 'ko_amy': A3V + 'Amy/Nooo.wav', 'ko_cream': A3V + 'Cream/Aah.wav',
    # iemand komt erin (na de omroeper)
    'in_sonic': A3V + 'Sonic/Okay.wav', 'in_tails': A3V + 'Tails/Okay.wav', 'in_knuckles': A3V + "Knuckles/Let's go.wav", 'in_amy': A3V + 'Amy/Hey.wav', 'in_cream': A3V + 'Cream/Here we go.wav',
    # omroeper: begin van de run, en gewonnen
    'count3': A2 % 208, 'count2': A2 % 209, 'count1': A2 % 210, 'countgo': A2 % 211, 'congrats': A3V + 'Announcer/Congratulations.wav',
    'eggmanlittle': A3V + 'Eggman/You little.wav', 'eggmanpay': A3V + "Eggman/You're going to pay for this.wav",
    'rougehi': RO + 'rouge hi sugar.wav', 'rougesee': RO + 'lets see what u got.wav', 'rougegiggle': RO + 'giggle.wav', 'rougewell': RO + 'well now.wav', 'rougehmm': RO + 'hmm alright.wav',
    'tailshehe': A3V + 'Tails/Hehehe.wav', 'knucklesha': A3V + 'Knuckles/Ha.wav', 'chaohappy': A3 % 516, 'chaohuh': A1 % 163,
    'silvernouse': CV + 'Silver voice/its no use.mp3',   # (Sonic the Hedgehog 2006, van Duncan)
}
SFX = {
    'countdone': A2 % 141,      # SE_STAGE_RESULT_COUNTER_DONE: de rings zijn geteld
    'mapmove': A2 % 213,        # SE_MAP_MOVE
    'rocketup': A2 % 248,       # SE_PROJECTILE_DROP: Eggmans raket gaat af
    'rockethit': A2 % 249,      # SE_PROJECTILE_IMPACT
    'tailstip': A3 % 513,       # SE_PICKUP_OMOCHAO_1
    'relicget': A3 % 517,       # SE_SPECIAL_KEY
    'emeraldget': A3 % 519,     # SE_GOAL_RING
    'timer': A2 % 139,          # SE_TIMER: de tijd is bijna op (nog 1 beurt voor je bevriest)
    'spring': A3 % 148,         # SE_SPRING
    'note1': A2 % 305, 'note2': A2 % 307, 'note3': A2 % 309, 'note4': A2 % 311,   # SE_MUSIC_PLANT_NOTES
}


def build(src, out, level, rate):
    raw = subprocess.run([FF, '-v', 'error', '-i', os.path.join(SRC, src), '-ac', '1', '-ar', '44100', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, '<i2').astype(float) / 32768
    on = np.where(np.abs(a) > 0.008)[0]
    a = a[max(0, on[0] - 200):on[-1] + 1200].copy()
    n = 2205
    loud = np.sort([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, max(1, len(a) - n), n)])[-3:].mean()
    a = np.tanh(a * level / loud * 1.06) * 0.97     # (zachte begrenzer: pieken worden rond in plaats van afgeknipt)
    a[-400:] *= np.linspace(1, 0, min(400, len(a)))
    subprocess.run([FF, '-y', '-v', 'error', '-f', 's16le', '-ar', '44100', '-ac', '1', '-i', '-', '-b:a', rate, out], input=(a * 32000).astype('<i2').tobytes(), check=True)


ONLY = sys.argv[2:]
for k, f in VOICES.items():
    if ONLY and k not in ONLY: continue
    build(f, os.path.join(OUT, 'voice', f'{k}.mp3'), 0.25, '80k')
for k, f in SFX.items():
    if ONLY and k not in ONLY: continue
    build(f, os.path.join(OUT, 'sfx', f'{k}.mp3'), 0.14, '80k')
print(len(VOICES), 'stemmen', len(SFX), 'geluiden')
