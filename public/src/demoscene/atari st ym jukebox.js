//  Atari ST YM2149 Music Disk — authentic ST copper menu, perspective checker floor,
//  sine-wave bitmap scroller, and live 3-channel YM2149 register & waveform playback.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.script('ymplayer', 'assets/audio/ym/YMPlayer.js');

        this.load.binary('ym0', 'assets/audio/ym/david_whittaker-thundercats.ym');
        this.load.binary('ym1', 'assets/audio/ym/mad_max-wings_of_death1.ym');
        this.load.binary('ym2', 'assets/audio/ym/count0-giga_dist.ym');
        this.load.binary('ym3', 'assets/audio/ym/A_Prehistoric_Tale_7.ym');
        this.load.binary('ym4', 'assets/audio/ym/jess-do_you_speak_russian.ym');
        this.load.binary('ym5', 'assets/audio/ym/big_alec-copperkaahbaahnaah.ym');

        this.load.image('atari', 'assets/demoscene/atari.png');
        this.load.image('checker', 'assets/demoscene/checker-floor.png');
        this.load.image('sunset', 'assets/demoscene/sunset-raster.png');
        this.load.image('coolmetal', 'assets/fonts/retro/16x16-cool-metal.png');
        this.load.image('bluemetal', 'assets/fonts/retro/16x16-blue-metal.png');
        this.load.image('star2', 'assets/demoscene/star2.png');
    }

    create ()
    {
        this.cache.bitmapFont.add('coolmetal', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'coolmetal',
            width: 16,
            height: 16,
            chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ/?!()-.,\'"0123456789 ',
            charsPerRow: 20
        }));

        this.cache.bitmapFont.add('bluemetal', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'bluemetal',
            width: 16,
            height: 16,
            chars: '!"#$%&\'()*+,-./0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            charsPerRow: 20
        }));

        //  Deep ST copper horizon sky + twinkling stars
        this.sky = this.add.sky({
            colors: [ 0x050518, 0x0b1138, 0x1e114a, 0x3b1254, 0x08081e ],
            bandHeight: 8
        }, 0, 0, 800, 392);

        this.sky.addStars({
            count: 90,
            speedX: -28,
            size: 2,
            color: 0xe0f2fe
        });

        //  Atari ST perspective checker floor across the lower screen (sways smoothly without seam)
        this.floor = this.add.image(400, 496, 'checker').setDisplaySize(880, 208).setDepth(2);

        //  Glowing copper horizon divider
        this.horizonCopper = this.add.sky({
            colors: [ 0x000000, 0xff2266, 0xffaa22, 0xffffaa, 0xffaa22, 0xff2266, 0x000000 ],
            bandHeight: 2,
            gradientHeight: 24,
            repeat: true,
            scrollSpeed: 36
        }, 0, 386, 800, 12).setDepth(4);

        //  Floating Atari Fuji emblem
        this.atariLogo = this.add.image(118, 102, 'atari').setScale(0.9).setDepth(6);

        //  Title header
        this.add.bitmapText(232, 34, 'coolmetal', 'ATARI ST YM2149').setScale(2).setDepth(6);
        this.add.bitmapText(234, 76, 'bluemetal', 'SOUNDCHIP MUSIC DISK').setScale(1.3).setDepth(6);

        //  Track selector menu panel
        const menuPanel = this.add.graphics().setDepth(5);
        menuPanel.fillStyle(0x070a1c, 0.85);
        menuPanel.fillRoundedRect(228, 114, 540, 256, 6);
        menuPanel.lineStyle(2, 0x60a5fa, 0.9);
        menuPanel.strokeRoundedRect(228, 114, 540, 256, 6);

        this.tracks = [
            { key: 'ym0', title: 'THUNDERCATS', author: 'DAVID WHITTAKER' },
            { key: 'ym1', title: 'WINGS OF DEATH', author: 'MAD MAX / JOCHEN HIPPEL' },
            { key: 'ym2', title: 'GIGA DIST (DECADE DEMO)', author: 'COUNT ZERO / E.I.' },
            { key: 'ym3', title: 'PREHISTORIC TALE LVL 1', author: 'JOCHEN HIPPEL' },
            { key: 'ym4', title: 'DO YOU SPEAK RUSSIAN?', author: 'JESS / OVERLANDERS' },
            { key: 'ym5', title: 'COPPERKAAHBAAHNAAH', author: 'BIG ALEC / DELTA FORCE' }
        ];

        this.selectorBar = this.add.rectangle(498, 146, 516, 26, 0x2563eb, 0.42).setDepth(6);
        this.menuRows = [];

        this.tracks.forEach((tr, idx) =>
        {
            const rowY = 146 + idx * 30;
            const hit = this.add.rectangle(498, rowY, 516, 26, 0xffffff, 0)
                .setDepth(6)
                .setInteractive({ useHandCursor: true });

            const label = this.add.text(248, rowY, `${idx + 1}. ${tr.title}`, {
                fontFamily: 'monospace',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#e2e8f0'
            }).setOrigin(0, 0.5).setDepth(7);

            const author = this.add.text(748, rowY, tr.author, {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#93c5fd'
            }).setOrigin(1, 0.5).setDepth(7);

            hit.on('pointerdown', (pointer, lx, ly, event) =>
            {
                event.stopPropagation();
                this.selectTrack(idx, true);
            });

            this.menuRows.push({ label, author, y: rowY });
        });

        this.metaText = this.add.text(248, 342, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#fde047'
        }).setDepth(7);

        //  Left side YM2149 3-channel VU + Oscilloscope box
        const chipPanel = this.add.graphics().setDepth(5);
        chipPanel.fillStyle(0x070a1c, 0.85);
        chipPanel.fillRoundedRect(26, 186, 184, 184, 6);
        chipPanel.lineStyle(2, 0xf472b6, 0.85);
        chipPanel.strokeRoundedRect(26, 186, 184, 184, 6);

        this.add.text(118, 200, 'YM2149 PSG CHIPS', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#f9a8d4'
        }).setOrigin(0.5).setDepth(7);

        this.vuGfx = this.add.graphics().setDepth(7);
        this.scopeGfx = this.add.graphics().setDepth(7);

        //  Classic Atari ST sine-wave scroller over the checker floor
        this.scrollPhase = 0;
        const scrollText = '          ATARI ST YM2149 MUSIC DISK RUNNING IN PHASER 4!   '
            + 'UNPACKING AUTHENTIC LHA LH5 YM2, YM3 AND YM5 REGISTER DUMPS IN REAL TIME!   '
            + 'FEATURING TUNES BY DAVID WHITTAKER, MAD MAX, COUNT ZERO, JESS AND BIG ALEC...   '
            + 'CLICK ANY TRACK OR PRESS 1-6 TO SWITCH SONGS, A/B/C TO MUTE PSG CHANNELS, M TO MUTE AUDIO!   '
            + 'POWER WITHOUT THE PRICE!          ';

        this.scroller = this.add.dynamicBitmapText(0, 466, 'bluemetal', scrollText)
            .setScale(2.1)
            .setDepth(8);

        this.scroller.setDisplayCallback(data =>
        {
            data.y += Math.sin(this.scrollPhase * 4.5 + data.index * 0.45) * 24;
            return data;
        });

        //  Bottom status & audio toggle bar
        this.add.rectangle(400, 584, 800, 32, 0x030712, 0.88).setDepth(20);

        this.audioBadge = this.add.text(18, 584, '', {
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

        this.add.text(782, 584, '1-6 / UP-DOWN: TRACK  |  A/B/C: MUTE CH  |  M: AUDIO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(1, 0.5).setDepth(21);

        //  Initialize YM2149 player
        this.player = new window.YMPlayer();
        this.trackIndex = 0;
        this.selectTrack(0, false);

        //  Click anywhere to unlock Web Audio (rewind from start on initial unlock)
        this.input.on('pointerdown', () =>
        {
            if (!this.player.isAudioRunning())
            {
                if (!this.player.playing)
                {
                    this.player.currentFrame = 0;
                    this.player.samplesToNextFrame = 0;
                }
                this.player.setMuted(false);
                this.player.play();
                this.updateAudioBadge();
            }
        });

        const digits = [ 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX' ];
        digits.forEach((keyName, idx) =>
        {
            this.input.keyboard.addKey(keyName).on('down', () => this.selectTrack(idx, this.player.playing && !this.player.muted));
        });

        this.input.keyboard.addKey('UP').on('down', () =>
        {
            const prev = (this.trackIndex + this.tracks.length - 1) % this.tracks.length;
            this.selectTrack(prev, this.player.playing && !this.player.muted);
        });

        this.input.keyboard.addKey('DOWN').on('down', () =>
        {
            const next = (this.trackIndex + 1) % this.tracks.length;
            this.selectTrack(next, this.player.playing && !this.player.muted);
        });

        this.input.keyboard.addKey('A').on('down', () => this.player.toggleChannelMute(0));
        this.input.keyboard.addKey('B').on('down', () => this.player.toggleChannelMute(1));
        this.input.keyboard.addKey('C').on('down', () => this.player.toggleChannelMute(2));
        this.input.keyboard.addKey('M').on('down', () => this.toggleAudio());

        this.events.once('shutdown', () => this.player.destroy());
        this.events.once('destroy', () => this.player.destroy());
    }

    selectTrack (index, autoplay)
    {
        this.trackIndex = index;
        const bin = this.cache.binary.get(this.tracks[index].key);
        this.player.load(bin);

        if (autoplay)
        {
            this.player.setMuted(false);
            this.player.play();
        }
        else
        {
            //  Pre-step slightly while locked so meters are lively on initial load
            for (let i = 0; i < 40; i++)
            {
                this.player.stepSilent(25);
            }
        }

        this.tweens.add({
            targets: this.selectorBar,
            y: this.menuRows[index].y,
            duration: 140,
            ease: 'Quad.easeOut'
        });

        this.menuRows.forEach((row, idx) =>
        {
            row.label.setColor(idx === index ? '#fde047' : '#cbd5e1');
            row.author.setColor(idx === index ? '#ffffff' : '#64748b');
        });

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
            this.audioBadge.setText('[ YM2149 AUDIO: ON ]').setColor('#4ade80');
        }
        else if (this.player.playing && this.player.muted)
        {
            this.audioBadge.setText('[ YM2149: MUTED ]').setColor('#f87171');
        }
        else
        {
            this.audioBadge.setText('[ CLICK FOR YM2149 AUDIO ]').setColor('#fde047');
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;
        this.scrollPhase += dt;

        this.player.stepSilent(Math.min(delta, 50));
        const st = this.player.getState();

        //  Bob Atari logo and sway perspective checker floor + scroll sine text
        this.atariLogo.y = 102 + Math.sin(this.scrollPhase * 2.3) * 6;
        this.floor.x = 400 + Math.sin(this.scrollPhase * 1.1) * 36;
        this.scroller.scrollX += 175 * dt;

        if (this.scroller.scrollX > 7600)
        {
            this.scroller.scrollX = 0;
        }

        //  Update YM file telemetry
        const sec = Math.floor(st.frame / st.rate);
        const totalSec = Math.floor(st.totalFrames / st.rate);
        const fmtTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        this.metaText.setText(
            `FORMAT: ${st.format}  |  CLOCK: ${(st.clock / 1000000).toFixed(1)}MHz @ ${st.rate}Hz  |  TIME: ${fmtTime(sec)} / ${fmtTime(totalSec)}`
        );

        //  Draw 3-channel YM2149 VU bars (Channels A, B, C)
        const vg = this.vuGfx;
        vg.clear();

        const chColors = [ 0x38bdf8, 0x4ade80, 0xfacc15 ];
        const baseBottom = 306;
        const maxH = 84;

        for (let i = 0; i < 3; i++)
        {
            const bx = 46 + i * 52;
            const muted = st.channelMute[i];
            const lvl = muted ? 0 : st.levels[i];

            vg.fillStyle(0x111827, 1);
            vg.fillRect(bx, baseBottom - maxH, 36, maxH);

            const segments = 12;
            const lit = Math.round(lvl * segments);

            for (let s = 0; s < lit; s++)
            {
                const segY = baseBottom - (s + 1) * 7 + 1;
                const segColor = s >= 10 ? 0xf43f5e : (s >= 7 ? 0xfb923c : chColors[i]);
                vg.fillStyle(segColor, 1);
                vg.fillRect(bx + 2, segY, 32, 5);
            }

            //  Envelope / noise status dots under each channel
            vg.fillStyle(st.envEnabled[i] ? 0xf472b6 : 0x1e293b, 1);
            vg.fillRect(bx + 4, baseBottom + 4, 12, 4);
            vg.fillStyle(st.noiseEnabled[i] ? 0xfde047 : 0x1e293b, 1);
            vg.fillRect(bx + 20, baseBottom + 4, 12, 4);
        }

        //  Draw live YM2149 oscilloscope trace
        const sg = this.scopeGfx;
        sg.clear();
        sg.fillStyle(0x020617, 1);
        sg.fillRect(38, 320, 160, 40);
        sg.lineStyle(1, 0x1e293b, 1);
        sg.strokeRect(38, 320, 160, 40);

        if (st.scope)
        {
            sg.lineStyle(1.5, 0x38bdf8, 1);
            sg.beginPath();
            const len = st.scope.length;
            for (let x = 0; x < 156; x += 2)
            {
                const sampleIdx = (st.scopePos + Math.floor((x / 156) * len)) % len;
                const v = Phaser.Math.Clamp(st.scope[sampleIdx], -1, 1);
                const py = 340 - v * 16;
                if (x === 0)
                {
                    sg.moveTo(40 + x, py);
                }
                else
                {
                    sg.lineTo(40 + x, py);
                }
            }
            sg.strokePath();
        }

        if (this.player.playing && !this.player.muted && this.player.isAudioRunning() && this.audioBadge.text !== '[ YM2149 AUDIO: ON ]')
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
    backgroundColor: '#050518',
    scene: Example
};

const game = new Phaser.Game(config);
