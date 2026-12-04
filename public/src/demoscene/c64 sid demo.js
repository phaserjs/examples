//  Commodore 64 SID Demo — authentic C64 palette, voice-reactive VIC-II border raster splits,
//  MOS 6581/8580 SID playback, 3-voice ADSR meters, and classic sine-wave bitmap scroller.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.plugin('SIDPlayerPlugin', 'assets/audio/sid/SIDPlayerPluginES5.js', true);
        this.load.script('jsSID', 'assets/audio/sid/jsSID.js');

        this.load.binary('sid0', 'assets/audio/sid/cybernoid2.sid');
        this.load.binary('sid1', 'assets/audio/sid/robocop.sid');
        this.load.binary('sid2', 'assets/audio/sid/thrust.sid');
        this.load.binary('sid3', 'assets/audio/sid/warhawk.sid');
        this.load.binary('sid4', 'assets/audio/sid/stormlord.sid');

        this.load.image('knight3', 'assets/fonts/retro/knight3.png');
        this.load.image('raster', 'assets/demoscene/raster-bw-800x16.png');
    }

    create ()
    {
        this.cache.bitmapFont.add('knight3', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'knight3',
            width: 31,
            height: 25,
            chars: Phaser.GameObjects.RetroFont.TEXT_SET6,
            charsPerRow: 10,
            spacing: { x: 1, y: 1 }
        }));

        //  Smooth classic C64 VIC-II raster bar color ramps (7-stripe luminance gradients)
        this.rasterBars = [
            {
                colors: [ 0x2e2c9b, 0x706deb, 0x75cec8, 0xffffff, 0x75cec8, 0x706deb, 0x2e2c9b ],
                centerY: 32,
                amp: 20,
                speed: 1.5,
                phase: 0
            },
            {
                colors: [ 0x553800, 0x8e5029, 0xedf171, 0xffffff, 0xedf171, 0x8e5029, 0x553800 ],
                centerY: 220,
                amp: 110,
                speed: 1.15,
                phase: 1.4
            },
            {
                colors: [ 0x813338, 0x8e3c97, 0xc46c71, 0xffffff, 0xc46c71, 0x8e3c97, 0x813338 ],
                centerY: 380,
                amp: 110,
                speed: 1.3,
                phase: 3.1
            },
            {
                colors: [ 0x2e2c9b, 0x56ac4d, 0xa9ff9f, 0xffffff, 0xa9ff9f, 0x56ac4d, 0x2e2c9b ],
                centerY: 568,
                amp: 20,
                speed: 1.5,
                phase: 3.14
            }
        ];

        this.smoothEnergy = 0;

        //  Outer C64 border + smooth gliding VIC-II raster bars
        this.borderGfx = this.add.graphics().setDepth(0);

        //  Inner C64 blue screen area
        this.add.rectangle(400, 300, 680, 480, 0x2e2c9b).setDepth(2);

        //  Classic C64 BASIC V2 boot header
        this.add.text(400, 86, '**** COMMODORE 64 BASIC V2 ****', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#706deb'
        }).setOrigin(0.5).setDepth(4);

        this.add.text(400, 110, '64K RAM SYSTEM  38911 BASIC BYTES FREE', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#706deb'
        }).setOrigin(0.5).setDepth(4);

        this.add.text(84, 140, 'READY.\nLOAD "PHASER4.SID",8,1\nRUN', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#a9ff9f',
            lineSpacing: 3
        }).setDepth(4);

        //  SID track selector pills
        this.tracks = [
            { key: 'sid0', name: 'CYBERNOID II' },
            { key: 'sid1', name: 'ROBOCOP' },
            { key: 'sid2', name: 'THRUST' },
            { key: 'sid3', name: 'WARHAWK' },
            { key: 'sid4', name: 'STORMLORD' }
        ];

        this.trackButtons = [];
        this.tracks.forEach((tr, idx) =>
        {
            const bx = 148 + idx * 126;
            const bg = this.add.rectangle(bx, 224, 118, 26, 0x1c1a6e)
                .setStrokeStyle(2, 0x706deb)
                .setDepth(4)
                .setInteractive({ useHandCursor: true });

            const txt = this.add.text(bx, 224, `${idx + 1}.${tr.name}`, {
                fontFamily: 'monospace',
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#75cec8'
            }).setOrigin(0.5).setDepth(5);

            bg.on('pointerdown', (pointer, lx, ly, event) =>
            {
                event.stopPropagation();
                this.loadTune(idx, 0, true);
            });

            this.trackButtons.push({ bg, txt });
        });

        //  SID metadata + 3-voice ADSR meter area
        this.infoText = this.add.text(84, 256, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#edf171',
            lineSpacing: 5
        }).setDepth(5);

        this.meterGfx = this.add.graphics().setDepth(5);

        //  Raster bars weaving behind the C64 sine scroller
        const rasterPalette = [ 0x75cec8, 0xa9ff9f, 0xedf171, 0xc46c71, 0x8e3c97 ];
        this.scrollRasters = rasterPalette.map((col, i) => ({
            sprite: this.add.image(400, 444, 'raster')
                .setDisplaySize(680, 14)
                .setTint(col)
                .setAlpha(0.75)
                .setDepth(3),
            phase: i * 0.6
        }));

        //  Classic C64 sine-wave bitmap scroller inside the inner screen
        this.scrollPhase = 0;
        const msg = '          *** COMMODORE 64 MOS 6581/8580 SID DEMO IN PHASER 4! ***   '
            + 'REAL 6510 CPU + SID CHIP EMULATION BY JSSID ... '
            + 'LISTENING TO CLASSICS BY JEROEN TEL, JONATHAN DUNN AND ROB HUBBARD!   '
            + 'PRESS 1-5 OR LEFT/RIGHT TO CHANGE TUNES, UP/DOWN FOR SUBTUNES, 6/8 TO SWITCH 6581/8580 CHIP!          ';

        this.scroller = this.add.dynamicBitmapText(60, 404, 'knight3', msg)
            .setSize(425, 76)
            .setScale(1.6)
            .setDepth(6);

        this.scroller.setDisplayCallback(data =>
        {
            data.y += 18 + Math.sin(this.scrollPhase * 4.5 + data.index * 0.45) * 14;
            return data;
        });

        //  Bottom clickable audio status inside the C64 screen
        this.audioBadge = this.add.text(84, 514, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#edf171'
        }).setOrigin(0, 0.5).setDepth(7).setInteractive({ useHandCursor: true });

        this.audioBadge.on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            this.toggleAudio();
        });

        this.add.text(716, 514, 'LEFT/RIGHT: TUNE  |  UP/DOWN: SUBTUNE  |  6/8: SID', {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#75cec8'
        }).setOrigin(1, 0.5).setDepth(7);

        //  Initialize SID player plugin
        this.sidPlayer = this.plugins.get('SIDPlayerPlugin');
        this.sidPlayer.setmodel(6581);
        this.tuneIndex = 0;
        this.subtune = 0;
        this.muted = false;
        this.voiceSmooth = [ 0.4, 0.3, 0.5 ];

        this.loadTune(0, 0, false);

        //  Click anywhere to unlock Web Audio
        this.input.on('pointerdown', () =>
        {
            this.muted = false;
            this.sidPlayer.resume();
            this.sidPlayer.playcont();
            this.updateAudioBadge();
        });

        const digits = [ 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE' ];
        digits.forEach((keyName, idx) =>
        {
            this.input.keyboard.addKey(keyName).on('down', () => this.loadTune(idx, 0, true));
        });

        this.input.keyboard.addKey('LEFT').on('down', () =>
        {
            const prev = (this.tuneIndex + this.tracks.length - 1) % this.tracks.length;
            this.loadTune(prev, 0, true);
        });

        this.input.keyboard.addKey('RIGHT').on('down', () =>
        {
            const next = (this.tuneIndex + 1) % this.tracks.length;
            this.loadTune(next, 0, true);
        });

        this.input.keyboard.addKey('UP').on('down', () =>
        {
            const max = Math.max(1, this.sidPlayer.getsubtunes());
            this.loadTune(this.tuneIndex, (this.subtune + 1) % max, true);
        });

        this.input.keyboard.addKey('DOWN').on('down', () =>
        {
            const max = Math.max(1, this.sidPlayer.getsubtunes());
            this.loadTune(this.tuneIndex, (this.subtune + max - 1) % max, true);
        });

        this.input.keyboard.addKey('SIX').on('down', () =>
        {
            this.sidPlayer.setmodel(6581);
            this.updateInfoText();
        });

        this.input.keyboard.addKey('EIGHT').on('down', () =>
        {
            this.sidPlayer.setmodel(8580);
            this.updateInfoText();
        });

        this.input.keyboard.addKey('M').on('down', () => this.toggleAudio());

        this.events.once('shutdown', () => this.sidPlayer.pause());
        this.events.once('destroy', () => this.sidPlayer.pause());
    }

    loadTune (index, subtune, unlockAudio)
    {
        this.tuneIndex = index;
        this.subtune = subtune;

        const sidData = this.cache.binary.get(this.tracks[index].key);
        this.sidPlayer.loadLocal(sidData, subtune);

        if (unlockAudio && !this.muted)
        {
            this.sidPlayer.resume();
        }
        else if (this.muted)
        {
            this.sidPlayer.pause();
        }

        //  Pre-step silently so voice envelopes are already active for first frame
        this.sidPlayer.stepSilent(1500);

        this.trackButtons.forEach((btn, idx) =>
        {
            const active = idx === index;
            btn.bg.setFillStyle(active ? 0x706deb : 0x1c1a6e);
            btn.txt.setColor(active ? '#ffffff' : '#75cec8');
        });

        this.updateInfoText();
        this.updateAudioBadge();
    }

    toggleAudio ()
    {
        if (!this.sidPlayer.isAudioRunning())
        {
            this.muted = false;
            this.sidPlayer.resume();
            this.sidPlayer.playcont();
        }
        else if (this.muted)
        {
            this.muted = false;
            this.sidPlayer.playcont();
        }
        else
        {
            this.muted = true;
            this.sidPlayer.pause();
        }

        this.updateAudioBadge();
    }

    updateAudioBadge ()
    {
        if (this.sidPlayer.isAudioRunning() && !this.muted)
        {
            this.audioBadge.setText('[ SID AUDIO: ON ]').setColor('#a9ff9f');
        }
        else if (this.muted)
        {
            this.audioBadge.setText('[ SID AUDIO: MUTED ]').setColor('#c46c71');
        }
        else
        {
            this.audioBadge.setText('[ CLICK FOR SID AUDIO ]').setColor('#edf171');
        }
    }

    updateInfoText ()
    {
        const title = this.sidPlayer.gettitle().replace(/\0/g, '').trim() || this.tracks[this.tuneIndex].name;
        const author = this.sidPlayer.getauthor().replace(/\0/g, '').trim();
        const info = this.sidPlayer.getinfo().replace(/\0/g, '').trim();

        this.infoText.setText([
            `TITLE  : ${title}`,
            `AUTHOR : ${author}`,
            `INFO   : ${info}`,
            `SUBTUNE: ${this.subtune + 1} / ${Math.max(1, this.sidPlayer.getsubtunes())}   CHIP: MOS ${this.sidPlayer.getmodel()}`
        ]);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;
        this.scrollPhase += dt;

        //  Step SID chip silently if browser AudioContext is still locked
        this.sidPlayer.stepSilent(Math.round(dt * 44100));

        const rawVoices = this.sidPlayer.getVoiceLevels();
        for (let i = 0; i < 3; i++)
        {
            this.voiceSmooth[i] = Phaser.Math.Linear(this.voiceSmooth[i], rawVoices[i], 0.35);
        }

        const energy = (this.voiceSmooth[0] + this.voiceSmooth[1] + this.voiceSmooth[2]) / 3;
        this.smoothEnergy = Phaser.Math.Linear(this.smoothEnergy, energy, 0.08);

        //  Draw silky-smooth gliding C64 VIC-II border raster bars (zero flicker)
        const bg = this.borderGfx;
        bg.clear();
        bg.fillStyle(0x706deb, 1);
        bg.fillRect(0, 0, 800, 600);

        const stripeH = 4 + this.smoothEnergy * 1.5;

        for (let b = 0; b < this.rasterBars.length; b++)
        {
            const bar = this.rasterBars[b];
            const barH = bar.colors.length * stripeH;
            const topY = bar.centerY + Math.sin(this.scrollPhase * bar.speed + bar.phase) * bar.amp - barH * 0.5;

            for (let s = 0; s < bar.colors.length; s++)
            {
                bg.fillStyle(bar.colors[s], 1);
                bg.fillRect(0, topY + s * stripeH, 800, stripeH + 0.5);
            }
        }

        //  Draw 3-Voice SID ADSR bar meters
        const mg = this.meterGfx;
        mg.clear();

        const voiceColors = [ 0x75cec8, 0xa9ff9f, 0xedf171 ];
        for (let v = 0; v < 3; v++)
        {
            const bx = 500 + v * 68;
            const by = 342;
            const maxH = 84;
            const lvl = this.voiceSmooth[v];

            mg.fillStyle(0x1c1a6e, 1);
            mg.fillRect(bx, by - maxH, 48, maxH);
            mg.lineStyle(2, 0x706deb, 1);
            mg.strokeRect(bx, by - maxH, 48, maxH);

            const barH = Math.round(lvl * (maxH - 6));
            if (barH > 0)
            {
                mg.fillStyle(voiceColors[v], 1);
                mg.fillRect(bx + 3, by - 3 - barH, 42, barH);
            }
        }

        //  Weave raster bars behind the sine scroller
        for (let i = 0; i < this.scrollRasters.length; i++)
        {
            const r = this.scrollRasters[i];
            r.sprite.y = 442 + Math.sin(this.scrollPhase * 3.1 + r.phase) * 28;
        }

        //  Scroll the C64 greetz text
        this.scroller.scrollX += 150 * dt;
        if (this.scroller.scrollX > 6200)
        {
            this.scroller.scrollX = 0;
        }

        if (!this.muted && this.sidPlayer.isAudioRunning() && this.audioBadge.text !== '[ SID AUDIO: ON ]')
        {
            this.updateAudioBadge();
        }
    }
}

const config = {
    type: Phaser.AUTO,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    pixelArt: true,
    backgroundColor: '#706deb',
    scene: Example
};

const game = new Phaser.Game(config);
