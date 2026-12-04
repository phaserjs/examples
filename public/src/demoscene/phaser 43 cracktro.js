//  Phaser 4.3 "Arrakis" Cracktro Pastiche — 1990s Amiga cracktro with Phaser 4.3 Sky 3D stars,
//  copper raster bars, interactive +6 trainer menu, sine-wave bitmap scroller, and ProTracker MOD music.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.script('protracker', 'assets/audio/protracker/ProTrackerPlayer.js');

        this.load.binary('mod0', 'assets/audio/protracker/global_trash_3_v2.mod');
        this.load.binary('mod1', 'assets/audio/protracker/just_spank_it.mod');
        this.load.binary('mod2', 'assets/audio/protracker/shampoo.mod');

        this.load.image('steel', 'assets/fonts/retro/steel.png');
        this.load.image('knight3', 'assets/fonts/retro/knight3.png');
        this.load.image('coolmetal', 'assets/fonts/retro/16x16-cool-metal.png');
        this.load.image('raster', 'assets/demoscene/raster-bw-800x16.png');
        this.load.image('ball', 'assets/demoscene/ball-tlb.png');
        this.load.image('star', 'assets/demoscene/star.png');
        this.load.image('vu', 'assets/sprites/vu.png');
    }

    create ()
    {
        //  Register retro bitmap fonts
        this.cache.bitmapFont.add('steel', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'steel',
            width: 32,
            height: 32,
            chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?" ',
            charsPerRow: 10
        }));

        this.cache.bitmapFont.add('knight3', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'knight3',
            width: 31,
            height: 25,
            chars: Phaser.GameObjects.RetroFont.TEXT_SET6,
            charsPerRow: 10,
            spacing: { x: 1, y: 1 }
        }));

        this.cache.bitmapFont.add('coolmetal', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'coolmetal',
            width: 16,
            height: 16,
            chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ/?!()-.,\'"0123456789 ',
            charsPerRow: 20
        }));

        //  Phaser 4.3 banded Sky + 3D warp starfield backdrop
        this.sky = this.add.sky({
            colors: [ 0x040614, 0x0a1030, 0x160a38, 0x050818 ],
            bandHeight: 16
        });

        this.stars = this.sky.addStars({
            is3D: true,
            count: 340,
            speedZ: 0.4,
            size: 3,
            farSize: 1,
            color: 0xffffff,
            farColor: 0x5599ff,
            farAlpha: 0.35
        });

        //  Classic horizontal copper bars gliding behind the logo
        const copperColors = [ 0xff2a6d, 0xff8c42, 0xffe66d, 0x38ef7d, 0x00d9ff, 0x9b5de5 ];
        this.copperBars = [];

        for (let i = 0; i < copperColors.length; i++)
        {
            const bar = this.add.image(400, 90, 'raster')
                .setTint(copperColors[i])
                .setAlpha(0.75)
                .setDepth(2);

            this.copperBars.push({ sprite: bar, phase: i * 0.55 });
        }

        //  Metallic copper separator strips using scrolling Phaser 4.3 Sky objects
        this.topCopper = this.add.sky({
            colors: [ 0x000000, 0x2266cc, 0x99eeff, 0xffffff, 0x99eeff, 0x2266cc, 0x000000 ],
            bandHeight: 2,
            gradientHeight: 24,
            repeat: true,
            scrollSpeed: 42
        }, 0, 148, 800, 10).setDepth(10);

        this.bottomCopper = this.add.sky({
            colors: [ 0x000000, 0xcc2266, 0xffaa44, 0xffffaa, 0xffaa44, 0xcc2266, 0x000000 ],
            bandHeight: 2,
            gradientHeight: 24,
            repeat: true,
            scrollSpeed: -42
        }, 0, 466, 800, 10).setDepth(10);

        //  Orbiting glossy demo balls flanking the cracked title logo
        this.orbitBalls = [];
        for (let i = 0; i < 8; i++)
        {
            const orb = this.add.image(400, 82, 'ball').setDepth(4);
            this.orbitBalls.push({ sprite: orb, angle: (i / 8) * Math.PI * 2 });
        }

        //  Hero cracktro logo: "PHASER 4.3"
        this.logoShadow = this.add.bitmapText(405, 60, 'steel', 'PHASER 4.3')
            .setOrigin(0.5)
            .setScale(2)
            .setTint(0x000000)
            .setAlpha(0.65)
            .setDepth(5);

        this.logoText = this.add.bitmapText(400, 56, 'steel', 'PHASER 4.3')
            .setOrigin(0.5)
            .setScale(2)
            .setDepth(6);

        this.subBanner = this.add.bitmapText(400, 120, 'coolmetal', 'CRACKED - TRAINED BY PHOTON STORM!')
            .setOrigin(0.5)
            .setScale(1.15)
            .setDepth(7);

        //  Decorative sparkle stars on the banner corners
        this.sparkLeft = this.add.image(66, 60, 'star').setDepth(8).setBlendMode(Phaser.BlendModes.ADD);
        this.sparkRight = this.add.image(734, 60, 'star').setDepth(8).setBlendMode(Phaser.BlendModes.ADD);

        this.tweens.add({
            targets: [ this.sparkLeft, this.sparkRight ],
            angle: 360,
            scale: { from: 0.75, to: 1.25 },
            duration: 1800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        //  Cracktro release info & interactive +6 Trainer panel
        const panel = this.add.graphics().setDepth(8);
        panel.fillStyle(0x070d24, 0.86);
        panel.fillRoundedRect(48, 168, 704, 224, 6);
        panel.lineStyle(2, 0x38bdf8, 0.9);
        panel.strokeRoundedRect(48, 168, 704, 224, 6);
        panel.lineStyle(1, 0xf472b6, 0.55);
        panel.strokeRoundedRect(54, 174, 692, 212, 4);

        this.add.text(400, 189, 'RELEASE: PHASER v4.3.0 "ARRAKIS"   |   PROTECTION: NONE (MIT!)   |   DISK: 1 OF 1', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#7dd3fc'
        }).setOrigin(0.5).setDepth(9);

        this.add.text(400, 210, '--- MEGA TRAINER (CLICK TO TOGGLE) ---', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#fde047'
        }).setOrigin(0.5).setDepth(9);

        this.trainers = [
            { label: 'UNLIMITED 60 FPS FRAME LOCK', active: true },
            { label: 'INFINITE WEBGL TEXTURE SLOTS', active: true },
            { label: 'ZERO DRAW CALL BATCHING', active: false },
            { label: 'UNLOCK SECRET WORLD3D ENGINE', active: true },
            { label: 'INFINITE LIVES IN ARCADE PHYSICS', active: true },
            { label: 'HYPER TURBO COPPER + WARP SPEED', active: false }
        ];

        this.trainerRows = [];
        this.trainers.forEach((tr, idx) =>
        {
            const rowY = 238 + idx * 24;
            const hit = this.add.rectangle(400, rowY, 660, 22, 0x1e293b, 0)
                .setDepth(9)
                .setInteractive({ useHandCursor: true });

            const text = this.add.text(84, rowY, '', {
                fontFamily: 'monospace',
                fontSize: '15px',
                color: '#e2e8f0'
            }).setOrigin(0, 0.5).setDepth(10);

            const badge = this.add.text(716, rowY, '', {
                fontFamily: 'monospace',
                fontSize: '15px',
                fontStyle: 'bold'
            }).setOrigin(1, 0.5).setDepth(10);

            hit.on('pointerover', () => hit.setFillStyle(0x1d4ed8, 0.35));
            hit.on('pointerout', () => hit.setFillStyle(0x1e293b, 0));
            hit.on('pointerdown', (pointer, lx, ly, event) =>
            {
                event.stopPropagation();
                this.toggleTrainer(idx);
            });

            this.trainerRows.push({ text, badge });
        });

        this.refreshTrainerUI();

        //  4-Channel Amiga Paula VU Meters built with bevelled sprites/vu.png (2x2 stereo layout)
        //  Flip vu.png once so green (low) sits on the left and red (peak) sits on the right
        if (!this.textures.exists('vu-lr'))
        {
            const vuSrc = this.textures.get('vu').getSourceImage();
            const vuCanvas = this.textures.createCanvas('vu-lr', vuSrc.width, vuSrc.height);
            const vctx = vuCanvas.getContext();
            vctx.translate(vuSrc.width, 0);
            vctx.scale(-1, 1);
            vctx.drawImage(vuSrc, 0, 0);
            vuCanvas.refresh();
        }

        this.vuDisplayW = 342;
        this.vuDisplayH = 22;
        this.vuFrameGfx = this.add.graphics().setDepth(9);
        this.vuPeakGfx = this.add.graphics().setDepth(12);
        this.vuMeters = [];

        const vuCoords = [
            { x: 48, y: 404 },
            { x: 410, y: 404 },
            { x: 48, y: 434 },
            { x: 410, y: 434 }
        ];

        vuCoords.forEach(pos =>
        {
            //  Recessed dark housing
            this.vuFrameGfx.fillStyle(0x030712, 0.92);
            this.vuFrameGfx.fillRect(pos.x - 2, pos.y - 2, this.vuDisplayW + 4, this.vuDisplayH + 4);
            this.vuFrameGfx.lineStyle(1, 0x334155, 0.95);
            this.vuFrameGfx.strokeRect(pos.x - 2, pos.y - 2, this.vuDisplayW + 4, this.vuDisplayH + 4);

            //  Dim unlit ghost track (green left -> red right)
            this.add.image(pos.x, pos.y, 'vu-lr')
                .setOrigin(0, 0)
                .setDisplaySize(this.vuDisplayW, this.vuDisplayH)
                .setAlpha(0.16)
                .setDepth(10);

            //  Lit active VU sprite cropped cleanly from left (green) to right (red)
            const lit = this.add.image(pos.x, pos.y, 'vu-lr')
                .setOrigin(0, 0)
                .setDisplaySize(this.vuDisplayW, this.vuDisplayH)
                .setDepth(11);

            //  Subtle vertical LED segment slits over the bar
            const slits = this.add.graphics().setDepth(11);
            slits.fillStyle(0x040614, 0.45);
            for (let sx = 12; sx < this.vuDisplayW; sx += 12)
            {
                slits.fillRect(pos.x + sx, pos.y, 2, this.vuDisplayH);
            }

            this.vuMeters.push({ lit, x: pos.x, y: pos.y });
        });

        //  Classic sine-wave bitmap scroller across the bottom band
        this.hsv = Phaser.Display.Color.HSVColorWheel();
        this.scrollPhase = 0;

        const greetText = '............ HEY CLAUDE, MAKE NO MISTAKES ....... PHOTON STORM PROUDLY PRESENTS --- PHASER 4.3 ARRAKIS --- 100 PERCENT CRACKED, TRAINED AND SINGLE PARTED. RELEASED DECEMBER 2026.'
            + ' BEFORE THE START OF THE SINGULARITY.   ORIGINAL SUPPLIED BY RICH   ...   '
            + 'GREETZ FLY TO: THE BUDBRAINS, MR.DOOB, THE LOST BOYS, FAIRLIGHT, PARADOX, QUARTEX, RAZOR 1911, KEFRENS, PHENOMENA, SCOOPEX AND ALL PHASER DEVS WORLDWIDE!   '
            + 'NO COPY PROTECTION CAN STOP THE BEAM RENDERER!   '
            + 'PRESS 1-6 TO TOGGLE CHEATS AND N FOR THE NEXT TUNE ...         '
            + 'KEEP THE DEMOSCENE ALIVE!      ';

        this.scroller = this.add.dynamicBitmapText(0, 502, 'knight3', greetText)
            .setScale(1.75)
            .setDepth(12);

        //  Wrap strictly after the final glyph leaves the left edge, re-entering off the right edge
        this.scrollerStartX = -(800 / this.scroller.scaleX) - 32;
        this.scrollerEndX = this.scroller.getTextBounds().local.width + 64;
        this.scroller.scrollX = -220;

        this.scroller.setDisplayCallback(data =>
        {
            const wave = Math.sin(this.scrollPhase * 4.2 + data.index * 0.42);
            data.y += wave * 14;
            const hueIdx = Math.floor((this.scrollPhase * 65 + data.index * 9) % 360);
            const col = this.hsv[hueIdx].color;
            data.tint.topLeft = 0xffffff;
            data.tint.topRight = 0xffffff;
            data.tint.bottomLeft = col;
            data.tint.bottomRight = col;
            return data;
        });

        //  Minimal bottom bar: audio status + N: NEXT TUNE only
        this.add.rectangle(400, 584, 800, 32, 0x020617, 0.9).setDepth(20);

        this.audioBadge = this.add.text(20, 584, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0, 0.5).setDepth(21).setInteractive({ useHandCursor: true });

        this.audioBadge.on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            this.toggleAudio();
        });

        this.add.text(780, 584, 'N: NEXT TUNE', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(1, 0.5).setDepth(21).setInteractive({ useHandCursor: true }).on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            const next = (this.trackIndex + 1) % this.tracks.length;
            this.loadTrack(next, this.player.playing && !this.player.muted);
        });

        //  Initialize Amiga ProTracker player with requested MOD playlist order
        this.tracks = [
            { key: 'mod0', name: 'SHAMPOO' },
            { key: 'mod1', name: 'JUST SPANK IT' },
            { key: 'mod2', name: 'GLOBAL TRASH 3 V2' }
        ];
        this.trackIndex = 0;
        this.player = new window.ProTrackerPlayer();
        this.loadTrack(0, false);

        //  Unlock Web Audio smoothly on first canvas click (start cleanly from the top of the MOD)
        this.input.on('pointerdown', () =>
        {
            if (!this.player.isAudioRunning())
            {
                if (!this.player.playing)
                {
                    this.player.initializePlayback();
                }
                this.player.setMuted(false);
                this.player.play();
                this.updateAudioBadge();
            }
        });

        //  Keyboard controls using idiomatic Phaser 4 string key names
        const digitKeys = [ 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX' ];
        digitKeys.forEach((keyName, idx) =>
        {
            this.input.keyboard.addKey(keyName).on('down', () => this.toggleTrainer(idx));
        });

        this.input.keyboard.addKey('N').on('down', () =>
        {
            const next = (this.trackIndex + 1) % this.tracks.length;
            this.loadTrack(next, this.player.playing && !this.player.muted);
        });

        this.input.keyboard.addKey('M').on('down', () => this.toggleAudio());

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.cameras.main.flash(180, 120, 220, 255, false);
        });

        this.events.once('shutdown', () => this.player.destroy());
        this.events.once('destroy', () => this.player.destroy());

        this.updateAudioBadge();
    }

    loadTrack (index, autoplay)
    {
        this.trackIndex = index;
        const bin = this.cache.binary.get(this.tracks[index].key);
        this.player.load(bin);

        if (autoplay)
        {
            this.player.play();
        }
        else
        {
            //  Preview a busy 4-channel pattern while locked (rewinds to pos 0 when audio starts)
            this.player.trackPos = Math.min(4, this.player.songLength - 1);
            for (let i = 0; i < 40; i++)
            {
                this.player.stepSilent(25);
            }
        }

        this.updateAudioBadge();
    }

    toggleAudio ()
    {
        if (!this.player.playing)
        {
            this.player.setMuted(false);
            this.player.play();
        }
        else if (!this.player.isAudioRunning())
        {
            this.player.setMuted(false);
            this.player.ensureAudio();
        }
        else
        {
            this.player.toggleMute();
        }

        this.updateAudioBadge();
    }

    updateAudioBadge ()
    {
        if (this.player.isAudioRunning())
        {
            this.audioBadge.setText('[ AUDIO: ON ]').setColor('#4ade80');
        }
        else if (this.player.playing && this.player.muted)
        {
            this.audioBadge.setText('[ AUDIO: MUTED ]').setColor('#f87171');
        }
        else
        {
            this.audioBadge.setText('[ CLICK FOR MOD AUDIO ]').setColor('#fde047');
        }
    }

    toggleTrainer (idx)
    {
        this.trainers[idx].active = !this.trainers[idx].active;
        this.refreshTrainerUI();

        //  Classic Amiga copper border flash on trainer toggle
        this.cameras.main.flash(110, 60, 180, 255, false);

        //  Trainer #6 genuinely boosts copper + starfield speed
        const turbo = this.trainers[5].active;
        this.stars.speedZ = turbo ? 1.35 : 0.4;
        this.topCopper.scrollSpeed = turbo ? 140 : 42;
        this.bottomCopper.scrollSpeed = turbo ? -140 : -42;
    }

    refreshTrainerUI ()
    {
        this.trainers.forEach((tr, idx) =>
        {
            const row = this.trainerRows[idx];
            const dots = '.'.repeat(Math.max(4, 54 - tr.label.length));
            row.text.setText(`[${idx + 1}] ${tr.label} ${dots}`);
            row.badge.setText(tr.active ? '[ ON  ]' : '[ OFF ]');
            row.badge.setColor(tr.active ? '#4ade80' : '#f43f5e');
        });
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;
        const speedMul = this.trainers[5].active ? 2.0 : 1.0;

        this.scrollPhase += dt * speedMul;

        //  Advance Paula silently if Web Audio hasn't been unlocked yet
        this.player.stepSilent(Math.min(delta, 50));
        const st = this.player.getState();

        //  Bounce the hero logo and copper bars
        const logoBob = Math.sin(this.scrollPhase * 2.6) * 7;
        this.logoText.y = 56 + logoBob;
        this.logoShadow.y = 60 + logoBob;
        this.subBanner.x = 400 + Math.sin(this.scrollPhase * 1.9) * 26;

        for (let i = 0; i < this.copperBars.length; i++)
        {
            const item = this.copperBars[i];
            item.sprite.y = 80 + Math.sin(this.scrollPhase * 2.4 + item.phase) * 50;
        }

        //  Orbit glossy 3D balls around the top title band
        for (let i = 0; i < this.orbitBalls.length; i++)
        {
            const orb = this.orbitBalls[i];
            const a = orb.angle + this.scrollPhase * 1.6;
            const z = Math.sin(a);
            orb.sprite.x = 400 + Math.cos(a) * 340;
            orb.sprite.y = 78 + z * 28;
            orb.sprite.setScale(0.65 + (z + 1) * 0.35);
            orb.sprite.setDepth(z > 0 ? 7 : 3);
        }

        //  Scroll the sine-wave greetz text until completely off the left edge
        this.scroller.scrollX += 115 * dt * speedMul;
        if (this.scroller.scrollX > this.scrollerEndX)
        {
            this.scroller.scrollX = this.scrollerStartX;
        }

        //  Update 4 bevelled sprites/vu.png meters + crisp peak-hold markers
        const pg = this.vuPeakGfx;
        pg.clear();

        for (let c = 0; c < 4; c++)
        {
            const ch = st.channels[c];
            const m = this.vuMeters[c];
            const boosted = Math.min(1, Math.pow(ch.vu, 0.78));
            const cropW = Math.round(boosted * 300);

            m.lit.setCrop(0, 0, cropW, 30);

            const holdVal = Math.min(1, Math.pow(ch.vuPeakHold, 0.78));
            if (holdVal > 0.02)
            {
                const holdX = m.x + Math.round(holdVal * (this.vuDisplayW - 4));
                pg.fillStyle(0xffffff, 0.95);
                pg.fillRect(holdX, m.y - 1, 4, this.vuDisplayH + 2);
            }
        }

        //  Keep audio badge accurate after browser gesture unlock
        if (this.player.playing && !this.player.muted && this.player.isAudioRunning() && this.audioBadge.text !== '[ AUDIO: ON ]')
        {
            this.updateAudioBadge();
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    pixelArt: true,
    backgroundColor: '#040614',
    scene: Example
};

const game = new Phaser.Game(config);
