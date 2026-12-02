class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');

        //  4-bar (7.68s) studio electronic stems locked to exactly 125 BPM (480ms per beat)
        this.load.audio('drums', [ 'assets/audio/tech/drums.ogg', 'assets/audio/tech/drums.mp3' ]);
        this.load.audio('bass', [ 'assets/audio/tech/bass.ogg', 'assets/audio/tech/bass.mp3' ]);
        this.load.audio('percussion', [ 'assets/audio/tech/percussion.ogg', 'assets/audio/tech/percussion.mp3' ]);
        this.load.audio('synth1', [ 'assets/audio/tech/synth1.ogg', 'assets/audio/tech/synth1.mp3' ]);
        this.load.audio('hitSfx', [ 'assets/audio/stacker/place.ogg', 'assets/audio/stacker/place.m4a' ]);
        this.load.audio('missSfx', 'assets/audio/SoundEffects/numkey_wrong.wav');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Title
        this.add.text(400, 26, 'Rhythm Timing', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  HUD stats
        this.hudText = this.add.text(30, 62, 'BPM: 125   |   COMBO: 0x   |   SCORE: 0', {
            font: 'bold 16px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        });

        //  Audio toggle button (top-right corner)
        this.audioEnabled = true;
        this.audioStarted = false;
        this.audioLoopCount = 0;
        this.lastSeekMs = 0;

        this.audioBtn = this.add.rectangle(710, 28, 152, 32, 0x065f46, 0.94)
            .setStrokeStyle(2, 0x4ade80)
            .setInteractive({ useHandCursor: true })
            .setDepth(20);
        this.audioLabel = this.add.text(710, 28, 'AUDIO: ON', {
            font: 'bold 13px Arial',
            fill: '#dcfce7'
        }).setOrigin(0.5).setDepth(21);

        this.audioBtn.on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            this.handleAudioButton();
        });

        //  Auto-play toggle button (directly below Audio button in top-right)
        this.autoPlay = true;
        this.modeBtn = this.add.rectangle(710, 72, 152, 32, 0x065f46, 0.94)
            .setStrokeStyle(2, 0x4ade80)
            .setInteractive({ useHandCursor: true })
            .setDepth(20);
        this.modeLabel = this.add.text(710, 72, 'AUTO-PLAY: ON', {
            font: 'bold 13px Arial',
            fill: '#dcfce7'
        }).setOrigin(0.5).setDepth(21);

        this.modeBtn.on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            this.ensureAudioUnlocked();
            this.toggleAuto(!this.autoPlay);
        });

        //  Active pattern + stem layer badges above the highway
        this.patternBadge = this.add.text(770, 144, 'BAR 1  •  DOUBLE TAP', {
            font: 'bold 13px Arial',
            fill: '#4ade80',
            backgroundColor: '#0f172a',
            padding: { x: 10, y: 4 }
        }).setOrigin(1, 0.5).setDepth(10);

        this.layersText = this.add.text(30, 144, 'STEMS: DRUMS', {
            font: 'bold 12px Arial',
            fill: '#94a3b8',
            backgroundColor: '#0f172a',
            padding: { x: 8, y: 4 }
        }).setOrigin(0, 0.5).setDepth(10);

        //  Beat Highway Track
        this.trackY = 230;
        this.hitX = 185;
        this.trackLeft = 30;
        this.trackRight = 770;
        this.add.rectangle(400, this.trackY, 740, 92, 0x0f172a, 0.88).setStrokeStyle(2, 0x334155);
        this.add.rectangle(400, this.trackY, 740, 2, 0x38bdf8, 0.35);

        //  Scrolling beat & bar grid graphics inside the highway
        this.gridGfx = this.add.graphics().setDepth(2);

        //  Glowing Strike Zone Ring at hitX
        this.hitZoneOuter = this.add.circle(this.hitX, this.trackY, 34, 0x38bdf8, 0.14)
            .setStrokeStyle(3, 0x38bdf8)
            .setDepth(4);
        this.add.rectangle(this.hitX, this.trackY, 4, 88, 0x38bdf8, 0.85).setDepth(4);
        this.add.text(this.hitX, this.trackY - 58, 'BEAT ZONE', {
            font: 'bold 12px Arial',
            fill: '#7dd3fc'
        }).setOrigin(0.5).setDepth(5);

        //  Equalizer bars stage + dancing knight below
        this.eqGfx = this.add.graphics();
        this.add.rectangle(400, 480, 740, 8, 0x38bdf8, 0.5);

        this.anims.create({
            key: 'attack',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 28,
            repeat: 0
        });
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 10,
            repeat: -1
        });

        this.dancer = this.add.sprite(this.hitX, 476, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(2.25);
        this.dancer.play('idle');

        //  Judgment banner
        this.judgeText = this.add.text(490, 336, 'PERFECT!', {
            font: 'bold 34px Arial',
            fill: '#4ade80',
            stroke: '#052e16',
            strokeThickness: 6
        }).setOrigin(0.5).setAlpha(0).setDepth(12);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'blue', 'yellow', 'white' ],
            speed: { min: 70, max: 210 },
            lifespan: 420,
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(11);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.92).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'SPACE or Click Track on the Beat!  •  Top-Right: Audio & Auto-Play  •  Build Combo to Layer Music', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  125 BPM timing constants (exact match to 7.68s = 16-beat tech audio loop)
        this.bpm = 125;
        this.beatMs = 60000 / this.bpm; //  480ms per quarter beat
        this.barMs = this.beatMs * 4;   //  1920ms per 4-beat bar
        this.loopMs = this.beatMs * 16; //  7680ms per 4-bar audio stem loop
        this.noteSpeed = 320;           //  px/s (153.6px per beat, 76.8px per eighth note)

        //  Six distinct 4-beat rhythmic fruit patterns cycling bar by bar
        this.patterns = [
            {
                name: 'DOUBLE TAP',
                color: '#4ade80',
                notes: [
                    { beat: 0, frame: 'Match3_Icon_16' },
                    { beat: 1, frame: 'Match3_Icon_13' },
                    { beat: 2, frame: 'Match3_Icon_11', accent: true },
                    { beat: 2.5, frame: 'Match3_Icon_11', accent: true },
                    { beat: 3, frame: 'Match3_Icon_14' }
                ]
            },
            {
                name: 'SYNCOPATED',
                color: '#facc15',
                notes: [
                    { beat: 0, frame: 'Match3_Icon_15' },
                    { beat: 1.5, frame: 'Match3_Icon_12', accent: true },
                    { beat: 2, frame: 'Match3_Icon_10' },
                    { beat: 3, frame: 'Match3_Icon_09' },
                    { beat: 3.5, frame: 'Match3_Icon_12', accent: true }
                ]
            },
            {
                name: 'GALLOP',
                color: '#f472b6',
                notes: [
                    { beat: 0, frame: 'Match3_Icon_10' },
                    { beat: 0.5, frame: 'Match3_Icon_11', accent: true },
                    { beat: 1, frame: 'Match3_Icon_16' },
                    { beat: 2, frame: 'Match3_Icon_10' },
                    { beat: 2.5, frame: 'Match3_Icon_11', accent: true },
                    { beat: 3, frame: 'Match3_Icon_16' }
                ]
            },
            {
                name: 'FOUR ON THE FLOOR',
                color: '#38bdf8',
                notes: [
                    { beat: 0, frame: 'Match3_Icon_16' },
                    { beat: 1, frame: 'Match3_Icon_14' },
                    { beat: 2, frame: 'Match3_Icon_13' },
                    { beat: 3, frame: 'Match3_Icon_09' }
                ]
            },
            {
                name: 'HEARTBEAT',
                color: '#a78bfa',
                notes: [
                    { beat: 0, frame: 'Match3_Icon_09' },
                    { beat: 0.5, frame: 'Match3_Icon_16', accent: true },
                    { beat: 2, frame: 'Match3_Icon_14' },
                    { beat: 2.5, frame: 'Match3_Icon_13', accent: true }
                ]
            },
            {
                name: 'EIGHTH RUSH',
                color: '#fb923c',
                notes: [
                    { beat: 0, frame: 'Match3_Icon_15' },
                    { beat: 1, frame: 'Match3_Icon_13' },
                    { beat: 2, frame: 'Match3_Icon_12', accent: true },
                    { beat: 2.5, frame: 'Match3_Icon_10', accent: true },
                    { beat: 3, frame: 'Match3_Icon_16', accent: true },
                    { beat: 3.5, frame: 'Match3_Icon_11', accent: true }
                ]
            }
        ];

        this.notes = [];
        this.combo = 0;
        this.score = 0;
        this.pulse = 0;
        this.songTime = 0;
        this.nextBarIndex = 0;
        this.lastShownBar = -1;

        //  Prepare synced 7.68s audio stems
        const loopMarker = {
            name: 'loop',
            start: 0,
            duration: 7.68,
            config: { loop: true }
        };

        this.stems = {
            drums: this.sound.add('drums'),
            bass: this.sound.add('bass'),
            percussion: this.sound.add('percussion'),
            synth1: this.sound.add('synth1')
        };

        for (const key of Object.keys(this.stems))
        {
            this.stems[key].addMarker(loopMarker);
        }

        if (this.sound.locked)
        {
            this.refreshAudioButton();
            this.sound.once('unlocked', () =>
            {
                if (this.audioEnabled && !this.audioStarted)
                {
                    this.startAudioTrack();
                }
            });
        }
        else
        {
            this.startAudioTrack();
        }

        //  Seed the first two bars ahead of songTime (starting on Beat 1 so the player has a 1-beat lead-in)
        this.spawnBar(0);
        this.spawnBar(1);
        this.nextBarIndex = 2;

        //  Controls: SPACE or clicking the highway plays manually (and unlocks audio if locked)
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.ensureAudioUnlocked();
            if (this.autoPlay)
            {
                this.toggleAuto(false);
            }
            this.tryHit();
        });

        this.input.on('pointerdown', (p) =>
        {
            this.ensureAudioUnlocked();
            if (p.y > 120 && p.y < 535)
            {
                if (this.autoPlay)
                {
                    this.toggleAuto(false);
                }
                this.tryHit();
            }
        });
    }

    ensureAudioUnlocked ()
    {
        if (this.sound.context && this.sound.context.state === 'suspended')
        {
            this.sound.context.resume().then(() =>
            {
                if (this.audioEnabled && !this.audioStarted)
                {
                    this.startAudioTrack();
                }
            });
        }
        else if (this.audioEnabled && !this.audioStarted)
        {
            this.startAudioTrack();
        }
    }

    handleAudioButton ()
    {
        if (!this.audioStarted)
        {
            this.audioEnabled = true;
            if (this.sound.context && this.sound.context.state === 'suspended')
            {
                this.sound.context.resume().then(() => this.startAudioTrack());
            }
            else
            {
                this.startAudioTrack();
            }
            return;
        }

        if (this.sound.context && this.sound.context.state === 'suspended')
        {
            this.sound.context.resume();
        }

        this.audioEnabled = !this.audioEnabled;
        this.updateStemVolumes();
        this.refreshAudioButton();
    }

    startAudioTrack ()
    {
        if (this.audioStarted)
        {
            return;
        }

        this.audioStarted = true;
        this.audioLoopCount = Math.floor(this.songTime / this.loopMs);
        const phaseSec = (this.songTime % this.loopMs) / 1000;
        this.lastSeekMs = phaseSec * 1000;

        this.stems.drums.play('loop', { seek: phaseSec, volume: 0 });
        this.stems.bass.play('loop', { seek: phaseSec, volume: 0 });
        this.stems.percussion.play('loop', { seek: phaseSec, volume: 0 });
        this.stems.synth1.play('loop', { seek: phaseSec, volume: 0 });

        this.updateStemVolumes();
        this.refreshAudioButton();
    }

    updateStemVolumes ()
    {
        if (!this.audioStarted)
        {
            return;
        }

        const active = this.audioEnabled;
        const hasBass = active && this.combo >= 3;
        const hasPerc = active && this.combo >= 6;
        const hasSynth = active && this.combo >= 10;

        this.stems.drums.setVolume(active ? 0.65 : 0);
        this.stems.bass.setVolume(hasBass ? 0.55 : 0);
        this.stems.percussion.setVolume(hasPerc ? 0.50 : 0);
        this.stems.synth1.setVolume(hasSynth ? 0.48 : 0);

        if (!active)
        {
            this.layersText.setText('STEMS: MUTED').setColor('#94a3b8');
        }
        else
        {
            const layers = [ 'DRUMS' ];
            if (hasBass) layers.push('BASS');
            if (hasPerc) layers.push('PERC');
            if (hasSynth) layers.push('SYNTH');
            this.layersText.setText(`STEMS: ${layers.join(' + ')}`).setColor('#7dd3fc');
        }
    }

    refreshAudioButton ()
    {
        if (!this.audioStarted && this.sound.locked)
        {
            this.audioLabel.setText('CLICK FOR AUDIO').setColor('#fef3c7');
            this.audioBtn.setFillStyle(0x92400e, 0.95).setStrokeStyle(2, 0xfbbf24);
        }
        else if (this.audioEnabled)
        {
            this.audioLabel.setText('AUDIO: ON').setColor('#dcfce7');
            this.audioBtn.setFillStyle(0x065f46, 0.94).setStrokeStyle(2, 0x4ade80);
        }
        else
        {
            this.audioLabel.setText('AUDIO: MUTED').setColor('#cbd5e1');
            this.audioBtn.setFillStyle(0x334155, 0.94).setStrokeStyle(2, 0x94a3b8);
        }
    }

    toggleAuto (state)
    {
        this.autoPlay = state;
        this.modeLabel.setText(state ? 'AUTO-PLAY: ON' : 'PLAYER MODE')
            .setColor(state ? '#dcfce7' : '#e0f2fe');
        this.modeBtn.setFillStyle(state ? 0x065f46 : 0x1e3a8a, 0.94)
            .setStrokeStyle(2, state ? 0x4ade80 : 0x38bdf8);
    }

    spawnBar (barIdx)
    {
        const pat = this.patterns[barIdx % this.patterns.length];
        const barStartMs = (barIdx * 4 + 1) * this.beatMs; //  1-beat lead-in so Bar 1 arrives smoothly

        for (const item of pat.notes)
        {
            const beatTime = barStartMs + item.beat * this.beatMs;
            const size = item.accent ? 40 : 48;

            //  Subtle glowing accent halo behind rapid/syncopated eighth-note pairs
            let halo = null;
            if (item.accent)
            {
                halo = this.add.circle(820, this.trackY, 24, 0xfacc15, 0.16)
                    .setStrokeStyle(2, 0xfacc15, 0.85)
                    .setDepth(5)
                    .setAlpha(0);
            }

            const spr = this.add.image(820, this.trackY, 'match3', item.frame)
                .setDisplaySize(size, size)
                .setDepth(6)
                .setAlpha(0);

            this.notes.push({
                spr,
                halo,
                beatTime,
                barIdx,
                accent: Boolean(item.accent),
                hit: false
            });
        }
    }

    destroyNoteVisuals (note)
    {
        if (note.spr)
        {
            note.spr.destroy();
            note.spr = null;
        }
        if (note.halo)
        {
            note.halo.destroy();
            note.halo = null;
        }
    }

    triggerJudgment (label, color, points)
    {
        if (points > 0)
        {
            this.combo++;
            this.score += points * (1 + Math.floor(this.combo / 5));
            this.sparks.explode(16, this.hitX, this.trackY);
            this.dancer.play('attack', true);

            if (this.audioEnabled && this.audioStarted)
            {
                this.sound.play('hitSfx', {
                    volume: 0.28,
                    detune: points >= 300 ? 200 : 0
                });
            }

            //  Expanding neon ring on strike
            const ring = this.add.circle(this.hitX, this.trackY, 32, color, 0)
                .setStrokeStyle(4, color)
                .setDepth(8);
            this.tweens.add({
                targets: ring,
                scale: 2.0,
                alpha: 0,
                duration: 340,
                onComplete: () => ring.destroy()
            });
        }
        else
        {
            this.combo = 0;
            if (this.audioEnabled && this.audioStarted)
            {
                this.sound.play('missSfx', { volume: 0.18 });
            }
        }

        this.updateStemVolumes();

        this.pulse = 1;
        this.judgeText.setText(label)
            .setColor(Phaser.Display.Color.IntegerToColor(color).rgba)
            .setAlpha(1)
            .setScale(1.22);
        this.tweens.killTweensOf(this.judgeText);
        this.tweens.add({
            targets: this.judgeText,
            scale: 1,
            alpha: 0,
            duration: 480,
            ease: 'Quad.easeOut'
        });

        this.hudText.setText(`BPM: ${this.bpm}   |   COMBO: ${this.combo}x   |   SCORE: ${this.score}`);
    }

    tryHit ()
    {
        let best = null;
        let bestDiff = 9999;

        for (const n of this.notes)
        {
            if (!n.hit)
            {
                const diff = Math.abs(n.beatTime - this.songTime);
                if (diff < bestDiff)
                {
                    bestDiff = diff;
                    best = n;
                }
            }
        }

        if (best && bestDiff <= 145)
        {
            best.hit = true;
            this.destroyNoteVisuals(best);
            if (bestDiff <= 70)
            {
                this.triggerJudgment('PERFECT!', 0x4ade80, 300);
            }
            else
            {
                this.triggerJudgment('GOOD', 0xfbbf24, 150);
            }
        }
        else
        {
            this.triggerJudgment('MISS', 0xf87171, 0);
        }
    }

    update (time, delta)
    {
        //  Lock songTime to the real Web Audio stem clock whenever running (zero drift!)
        const audioRunning = this.audioStarted && this.stems.drums.isPlaying && (!this.sound.context || this.sound.context.state === 'running');
        if (audioRunning)
        {
            const seekMs = this.stems.drums.seek * 1000;
            if (seekMs + 1000 < this.lastSeekMs)
            {
                this.audioLoopCount++;
            }
            this.lastSeekMs = seekMs;
            this.songTime = this.audioLoopCount * this.loopMs + seekMs;
        }
        else
        {
            this.songTime += delta;
        }

        this.pulse = Math.max(0, this.pulse - delta * 0.0045);

        //  Update current bar / rhythmic pattern badge
        const activeBar = Math.max(0, Math.floor((this.songTime - this.beatMs * 0.5) / this.barMs));
        if (activeBar !== this.lastShownBar)
        {
            this.lastShownBar = activeBar;
            const pat = this.patterns[activeBar % this.patterns.length];
            this.patternBadge.setText(`BAR ${activeBar + 1}  •  ${pat.name}`).setColor(pat.color);
        }

        //  Spawn upcoming bars well ahead of the right highway edge
        while ((this.nextBarIndex * 4 + 1) * this.beatMs - this.songTime < 2800)
        {
            this.spawnBar(this.nextBarIndex++);
        }

        //  Draw scrolling beat ticks & bar dividers along the highway
        this.gridGfx.clear();
        const firstBeat = Math.floor((this.songTime - 600) / this.beatMs);
        const lastBeat = Math.ceil((this.songTime + 2200) / this.beatMs);
        for (let b = firstBeat; b <= lastBeat; b++)
        {
            const beatTime = b * this.beatMs;
            const x = this.hitX + ((beatTime - this.songTime) / 1000) * this.noteSpeed;
            if (x > this.trackLeft + 4 && x < this.trackRight - 4)
            {
                const isBarStart = ((b - 1) % 4 === 0) && b >= 1;
                if (isBarStart)
                {
                    this.gridGfx.lineStyle(2, 0x64748b, 0.65);
                    this.gridGfx.lineBetween(x, this.trackY - 42, x, this.trackY + 42);
                }
                else
                {
                    this.gridGfx.lineStyle(1, 0x334155, 0.55);
                    this.gridGfx.lineBetween(x, this.trackY - 26, x, this.trackY + 26);
                }
            }
        }

        //  Move fruit notes along the highway
        for (let i = this.notes.length - 1; i >= 0; i--)
        {
            const n = this.notes[i];
            if (n.hit)
            {
                this.notes.splice(i, 1);
                continue;
            }

            const remainingSec = (n.beatTime - this.songTime) / 1000;
            const x = this.hitX + remainingSec * this.noteSpeed;

            //  Smoothly fade fruits into the highway at the right edge
            const alpha = x > this.trackRight ? 0 : Phaser.Math.Clamp((this.trackRight - x) / 48, 0, 1);
            n.spr.setPosition(x, this.trackY).setAlpha(alpha);
            if (n.halo)
            {
                n.halo.setPosition(x, this.trackY).setAlpha(alpha);
            }

            if (this.autoPlay && remainingSec <= 0.015)
            {
                n.hit = true;
                this.destroyNoteVisuals(n);
                this.notes.splice(i, 1);
                this.triggerJudgment('PERFECT!', 0x4ade80, 300);
                continue;
            }

            if (remainingSec < -0.15)
            {
                n.hit = true;
                this.destroyNoteVisuals(n);
                this.notes.splice(i, 1);
                this.triggerJudgment('MISS', 0xf87171, 0);
            }
        }

        //  Quarter-beat kick thump visual synced directly to the 125 BPM downbeats
        const beatFrac = (this.songTime % this.beatMs) / this.beatMs;
        const kickBounce = Math.pow(1 - beatFrac, 3);

        this.hitZoneOuter.setScale(1 + Math.max(this.pulse * 0.22, kickBounce * 0.14));
        this.dancer.setScale(2.25, 2.25 + Math.max(this.pulse * 0.22, kickBounce * 0.12));

        //  Reactive Equalizer Bars
        const g = this.eqGfx;
        g.clear();
        for (let i = 0; i < 18; i++)
        {
            const bx = 290 + i * 25;
            const wave = Math.abs(Math.sin(this.songTime * 0.0085 + i * 0.55));
            const h = 16 + wave * (42 + (this.pulse * 55 + kickBounce * 35));
            const col = i % 3 === 0 ? 0x38bdf8 : (i % 3 === 1 ? 0x818cf8 : 0x4ade80);
            g.fillStyle(col, 0.8);
            g.fillRect(bx, 476 - h, 16, h);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
