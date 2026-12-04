//  Commodore 1084S Amiga ProTracker Music Disk — 4-channel Paula oscilloscopes,
//  peak-hold VU meters, A500 LED low-pass filter toggle, and interactive MOD selector.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.script('protracker', 'assets/audio/protracker/ProTrackerPlayer.js');

        this.load.binary('mod0', 'assets/audio/protracker/enigma.mod');
        this.load.binary('mod1', 'assets/audio/protracker/elysium.mod');
        this.load.binary('mod2', 'assets/audio/protracker/macrocosm.mod');
        this.load.binary('mod3', 'assets/audio/protracker/overload.mod');
        this.load.binary('mod4', 'assets/audio/protracker/the_sweat_shop.mod');

        this.load.image('monitor', 'assets/demoscene/monitor.png');
        this.load.image('disk', 'assets/demoscene/xxxint-disk.png');
        this.load.image('bluemetal', 'assets/fonts/retro/16x16-blue-metal.png');
        this.load.image('font171', 'assets/fonts/retro/171.png');
    }

    create ()
    {
        this.cache.bitmapFont.add('bluemetal', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'bluemetal',
            width: 16,
            height: 16,
            chars: '!"#$%&\'()*+,-./0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            charsPerRow: 20
        }));

        this.cache.bitmapFont.add('font171', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'font171',
            width: 16,
            height: 18,
            chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ| 0123456789*#!@:.,\\?-+=^$£()\'',
            charsPerRow: 19,
            spacing: { x: 0, y: 1 }
        }));

        //  Commodore 1084S monitor bezel (320x256 scaled to 800x600)
        this.add.image(400, 300, 'monitor').setDisplaySize(800, 600).setDepth(0);

        //  Inner CRT screen backdrop aligned cleanly inside the 1084S bezel opening
        this.crtBg = this.add.sky({
            colors: [ 0x060b1e, 0x0d1a3d, 0x09132e, 0x050918 ],
            bandHeight: 6
        }, 32, 26, 736, 496).setDepth(1);

        //  Header inside the 1084S CRT
        this.add.bitmapText(52, 42, 'bluemetal', 'AMIGA PROTRACKER 2.1').setScale(1.45).setDepth(3);

        this.diskIcon = this.add.image(706, 86, 'disk').setScale(0.32).setDepth(4);
        this.tweens.add({
            targets: this.diskIcon,
            y: 94,
            angle: { from: -4, to: 4 },
            duration: 1600,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        //  Live tracker telemetry bar
        this.telemetryText = this.add.text(52, 76, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#7dd3fc'
        }).setDepth(3);

        this.filterBadge = this.add.text(52, 98, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#f87171'
        }).setDepth(3).setInteractive({ useHandCursor: true });

        this.filterBadge.on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            this.player.toggleFilter();
        });

        //  Track selector pills
        this.tracks = [
            { key: 'mod0', label: 'ENIGMA' },
            { key: 'mod1', label: 'ELYSIUM' },
            { key: 'mod2', label: 'MACROCOSM' },
            { key: 'mod3', label: 'OVERLOAD' },
            { key: 'mod4', label: 'SWEAT SHOP' }
        ];

        this.trackButtons = [];
        this.tracks.forEach((tr, idx) =>
        {
            const bx = 52 + idx * 120;
            const by = 132;
            const bg = this.add.rectangle(bx + 54, by, 110, 24, 0x1e293b, 0.95)
                .setStrokeStyle(1, 0x475569)
                .setDepth(3)
                .setInteractive({ useHandCursor: true });

            const txt = this.add.text(bx + 54, by, `${idx + 1}:${tr.label}`, {
                fontFamily: 'monospace',
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#cbd5e1'
            }).setOrigin(0.5).setDepth(4);

            bg.on('pointerdown', (pointer, lx, ly, event) =>
            {
                event.stopPropagation();
                this.selectTrack(idx, true);
            });

            this.trackButtons.push({ bg, txt });
        });

        //  4-Channel Paula Oscilloscope + VU Panel layout (2x2 grid inside the CRT)
        this.channelBoxes = [
            { x: 52, y: 162, w: 340, h: 126, label: 'CH 1  PAULA LEFT', color: 0x38bdf8 },
            { x: 408, y: 162, w: 340, h: 126, label: 'CH 2  PAULA RIGHT', color: 0x4ade80 },
            { x: 52, y: 300, w: 340, h: 126, label: 'CH 3  PAULA RIGHT', color: 0xfacc15 },
            { x: 408, y: 300, w: 340, h: 126, label: 'CH 4  PAULA LEFT', color: 0xf472b6 }
        ];

        this.channelLabels = [];
        this.channelBoxes.forEach((box, idx) =>
        {
            const hit = this.add.rectangle(box.x + box.w / 2, box.y + box.h / 2, box.w, box.h, 0x020617, 0.78)
                .setStrokeStyle(1.5, box.color, 0.75)
                .setDepth(3)
                .setInteractive({ useHandCursor: true });

            hit.on('pointerdown', (pointer, lx, ly, event) =>
            {
                event.stopPropagation();
                this.player.toggleChannelMute(idx);
            });

            const lbl = this.add.text(box.x + 10, box.y + 8, box.label, {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#e2e8f0'
            }).setDepth(5);

            const status = this.add.text(box.x + box.w - 10, box.y + 8, 'ON', {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#4ade80'
            }).setOrigin(1, 0).setDepth(5);

            this.channelLabels.push({ lbl, status });
        });

        this.scopeGfx = this.add.graphics().setDepth(5);

        //  Scrolling retro ticker inside the bottom of the 1084S CRT
        const tickerStr = '          COMMODORE AMIGA 500 PAULA 4-CHANNEL PROTRACKER PLAYER ... '
            + 'CLICK ANY CHANNEL SCOPE OR PRESS 1-4 TO MUTE VOICES ... '
            + 'PRESS F TO TOGGLE THE AUTHENTIC A500 LOW-PASS LED FILTER ... '
            + 'LEFT/RIGHT ARROWS SWITCH MODULES ... M TOGGLES AUDIO!          ';

        this.ticker = this.add.dynamicBitmapText(46, 444, 'font171', tickerStr)
            .setSize(615, 22)
            .setScale(1.15)
            .setDepth(5);

        //  Audio status + controls inside lower CRT edge
        this.audioBadge = this.add.text(52, 492, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0, 0.5).setDepth(6).setInteractive({ useHandCursor: true });

        this.audioBadge.on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            this.toggleAudio();
        });

        this.add.text(748, 492, '1-4: MUTE CH  |  F: A500 FILTER  |  LEFT/RIGHT: MOD', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#94a3b8'
        }).setOrigin(1, 0.5).setDepth(6);

        //  Subtle CRT scanlines across the 1084S glass
        const scan = this.add.graphics().setDepth(10);
        scan.fillStyle(0x000000, 0.16);
        for (let y = 26; y < 522; y += 4)
        {
            scan.fillRect(32, y, 736, 1);
        }

        //  Initialize ProTracker player
        this.player = new window.ProTrackerPlayer();
        this.trackIndex = 0;
        this.selectTrack(0, false);

        //  Unlock Web Audio on first click
        this.input.on('pointerdown', () =>
        {
            if (!this.player.isAudioRunning())
            {
                this.player.setMuted(false);
                this.player.play();
                this.updateAudioBadge();
            }
        });

        this.input.keyboard.addKey('ONE').on('down', () => this.player.toggleChannelMute(0));
        this.input.keyboard.addKey('TWO').on('down', () => this.player.toggleChannelMute(1));
        this.input.keyboard.addKey('THREE').on('down', () => this.player.toggleChannelMute(2));
        this.input.keyboard.addKey('FOUR').on('down', () => this.player.toggleChannelMute(3));
        this.input.keyboard.addKey('F').on('down', () => this.player.toggleFilter());
        this.input.keyboard.addKey('M').on('down', () => this.toggleAudio());

        this.input.keyboard.addKey('LEFT').on('down', () =>
        {
            const prev = (this.trackIndex + this.tracks.length - 1) % this.tracks.length;
            this.selectTrack(prev, this.player.playing && !this.player.muted);
        });

        this.input.keyboard.addKey('RIGHT').on('down', () =>
        {
            const next = (this.trackIndex + 1) % this.tracks.length;
            this.selectTrack(next, this.player.playing && !this.player.muted);
        });

        this.events.once('shutdown', () => this.player.destroy());
        this.events.once('destroy', () => this.player.destroy());
    }

    selectTrack (index, autoplay)
    {
        this.trackIndex = index;
        const bin = this.cache.binary.get(this.tracks[index].key);
        this.player.load(bin);

        //  Pre-step so all 4 Paula scopes and VU bars show real music immediately
        for (let i = 0; i < 24; i++)
        {
            this.player.stepSilent(20);
        }

        if (autoplay)
        {
            this.player.setMuted(false);
            this.player.play();
        }

        this.trackButtons.forEach((btn, idx) =>
        {
            const active = idx === index;
            btn.bg.setFillStyle(active ? 0x2563eb : 0x1e293b, 0.95);
            btn.bg.setStrokeStyle(1.5, active ? 0x93c5fd : 0x475569);
            btn.txt.setColor(active ? '#ffffff' : '#94a3b8');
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
            this.audioBadge.setText('[ PAULA AUDIO: ON ]').setColor('#4ade80');
        }
        else if (this.player.playing && this.player.muted)
        {
            this.audioBadge.setText('[ PAULA AUDIO: MUTED ]').setColor('#f87171');
        }
        else
        {
            this.audioBadge.setText('[ CLICK MONITOR FOR PAULA AUDIO ]').setColor('#fde047');
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        this.player.stepSilent(Math.min(delta, 50));
        const st = this.player.getState();

        this.ticker.scrollX += 110 * dt;
        if (this.ticker.scrollX > 3600)
        {
            this.ticker.scrollX = 0;
        }

        const posStr = String(st.trackPos).padStart(2, '0') + '/' + String(st.songLength).padStart(2, '0');
        const patStr = String(st.pattern).padStart(2, '0');
        const rowStr = String(st.row).padStart(2, '0');

        this.telemetryText.setText(
            `SONG: ${(st.title || this.tracks[this.trackIndex].label).toUpperCase().padEnd(18)}  POS:${posStr}  PAT:${patStr}  ROW:${rowStr}  BPM:${st.bpm}`
        );

        this.filterBadge.setText(`A500 LED FILTER: ${st.filterOn ? 'ON (WARM)' : 'OFF (CRISP)'}  [PRESS F]`);
        this.filterBadge.setColor(st.filterOn ? '#f87171' : '#38bdf8');

        //  Draw real-time Paula 4-channel oscilloscopes & peak-hold VU bars
        const g = this.scopeGfx;
        g.clear();

        for (let c = 0; c < 4; c++)
        {
            const box = this.channelBoxes[c];
            const ch = st.channels[c];
            const ui = this.channelLabels[c];

            ui.status.setText(ch.muted ? 'MUTED' : `SMP ${String(ch.sampleIdx).padStart(2, '0')}`);
            ui.status.setColor(ch.muted ? '#f43f5e' : '#4ade80');

            //  Center baseline
            const midY = box.y + 66;
            g.lineStyle(1, 0x1e293b, 0.9);
            g.lineBetween(box.x + 10, midY, box.x + box.w - 10, midY);

            //  Live Paula scope waveform
            const scope = ch.scope;
            const len = scope.length;
            const traceW = box.w - 20;

            g.lineStyle(2, ch.muted ? 0x475569 : box.color, 1);
            g.beginPath();
            for (let x = 0; x <= traceW; x += 2)
            {
                const idx = (ch.scopePos + Math.floor((x / traceW) * len)) % len;
                const val = Phaser.Math.Clamp(scope[idx] * 1.6, -1, 1);
                const py = midY - val * 34;
                if (x === 0)
                {
                    g.moveTo(box.x + 10 + x, py);
                }
                else
                {
                    g.lineTo(box.x + 10 + x, py);
                }
            }
            g.strokePath();

            //  Bottom segmented VU bar with peak hold
            const vuY = box.y + box.h - 18;
            const vuW = box.w - 20;
            g.fillStyle(0x0f172a, 1);
            g.fillRect(box.x + 10, vuY, vuW, 10);

            const fillW = Math.round((ch.muted ? 0 : ch.vu) * vuW);
            if (fillW > 0)
            {
                g.fillStyle(box.color, 0.9);
                g.fillRect(box.x + 10, vuY, fillW, 10);
            }

            const holdX = box.x + 10 + Math.round((ch.muted ? 0 : ch.vuPeakHold) * (vuW - 3));
            g.fillStyle(0xffffff, 1);
            g.fillRect(holdX, vuY - 1, 3, 12);
        }

        if (this.player.playing && !this.player.muted && this.player.isAudioRunning() && this.audioBadge.text !== '[ PAULA AUDIO: ON ]')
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
    backgroundColor: '#111111',
    scene: Example
};

const game = new Phaser.Game(config);
