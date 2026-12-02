class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 492, 800, 42, 0x1e293b).setStrokeStyle(2, 0x475569);

        this.add.text(400, 26, 'Lore Collectibles', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        //  Top-right Lore Codex counter badge
        this.add.rectangle(692, 74, 152, 34, 0x0f172a, 0.94).setStrokeStyle(2, 0xfacc15);
        this.counterText = this.add.text(692, 74, 'LOGS: 1 / 4', {
            fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        //  4 Lore Audio Logs / Data Scrolls placed across the corridor
        this.logs = [
            {
                id: 'LOG 01', title: 'ENGINEER\'S NOTE', x: 140, icon: 'Match3_Icon_12', found: true,
                body: '"Reactor seals are humming louder tonight. Command says\nit\'s harmless, yet the bulkheads vibrate under our boots."'
            },
            {
                id: 'LOG 02', title: 'SECURITY TAPE #07', x: 318, icon: 'Match3_Icon_15', found: false,
                body: '"02:14 AM — Motion sensors tripped in Bay 4. Something\nslipped past the airlock before lockdown could engage!"'
            },
            {
                id: 'LOG 03', title: 'CAPTAIN\'S JOURNAL', x: 504, icon: 'Match3_Icon_19', found: false,
                body: '"We sealed the inner vault and hid the override key\nbehind the observatory mural. If anyone hears this, run."'
            },
            {
                id: 'LOG 04', title: 'FINAL TRANSMISSION', x: 676, icon: 'Match3_Icon_24', found: false,
                body: '"Beacon launched into deep space. Every log on this deck\ntells the true story of Station Helios. Don\'t forget us."'
            }
        ];

        this.logs.forEach((log, idx) =>
        {
            const glow = this.add.image(log.x, 452, 'flares', 'yellow').setScale(0.65).setBlendMode('ADD').setAlpha(log.found ? 0 : 0.7);
            const item = this.add.image(log.x, 452, 'match3', log.icon).setDisplaySize(44, 44)
                .setInteractive({ useHandCursor: true }).setAlpha(log.found ? 0.28 : 1);
            const tag = this.add.text(log.x, 488, log.id, {
                fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: log.found ? '#4ade80' : '#fde047'
            }).setOrigin(0.5);

            if (!log.found)
            {
                this.tweens.add({ targets: item, y: 444, duration: 680, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            }

            item.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.collectOrRead(idx);
            });

            log.glow = glow;
            log.item = item;
            log.tag = tag;
        });

        //  Floating Lore Reader Modal (Audio Log / Diary entry viewer)
        this.modal = this.add.container(400, 224).setDepth(10);
        const panelBg = this.add.rectangle(0, 0, 566, 206, 0x0f172a, 0.96).setStrokeStyle(3, 0xfacc15);
        this.modalHeader = this.add.text(-256, -78, 'AUDIO LOG  —  LOG 01', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#fde047'
        });
        this.modalSub = this.add.text(-256, -52, '', {
            fontFamily: 'Arial', fontSize: '17px', fontStyle: 'bold', color: '#38bdf8'
        });
        this.modalBody = this.add.text(-256, -14, '', {
            fontFamily: 'Arial', fontSize: '15px', color: '#f1f5f9', lineSpacing: 6
        });

        //  Decorative audio waveform bars on top-right of modal
        this.waveBars = [];
        for (let i = 0; i < 10; i++)
        {
            const bar = this.add.rectangle(160 + i * 10, -64, 5, 18, 0xfacc15);
            this.waveBars.push(bar);
        }

        //  Codex Prev / Next buttons inside modal
        const prevBtn = this.add.rectangle(-186, 72, 118, 30, 0x1e293b).setStrokeStyle(1.5, 0x64748b).setInteractive({ useHandCursor: true });
        const prevTxt = this.add.text(-186, 72, '◀ PREV LOG', { fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#e2e8f0' }).setOrigin(0.5);
        const nextBtn = this.add.rectangle(-50, 72, 118, 30, 0x1e293b).setStrokeStyle(1.5, 0x64748b).setInteractive({ useHandCursor: true });
        const nextTxt = this.add.text(-50, 72, 'NEXT LOG ▶', { fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#e2e8f0' }).setOrigin(0.5);
        this.modalStatus = this.add.text(254, 72, 'ARCHIVE PLAYING ●', {
            fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#4ade80'
        }).setOrigin(1, 0.5);

        prevBtn.on('pointerdown', () => { this.autoDemo = false; this.cycleFound(-1); });
        nextBtn.on('pointerdown', () => { this.autoDemo = false; this.cycleFound(1); });

        this.modal.add([ panelBg, this.modalHeader, this.modalSub, this.modalBody, prevBtn, prevTxt, nextBtn, nextTxt, this.modalStatus, ...this.waveBars ]);

        //  Explorer sprite patrolling the deck
        this.hero = this.add.image(234, 434, 'monsters', 'hero-ranger').setScale(0.62).setDepth(6);
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ], lifespan: 440, speed: { min: 50, max: 140 },
            scale: { start: 0.38, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(12);

        this.add.text(400, 568, 'Move with Left/Right arrows or click any glowing Lore Log on the floor to collect & play its story entry', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.autoDemo = true;
        this.openIdx = 0;
        this.openLog(0);

        //  Auto-demo walks to Log 02 right away so thumbnail shows collection burst + LOG 02 reader open + 2/4 counter
        this.collectOrRead(1);
        this.time.addEvent({
            delay: 2600,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                const next = (this.openIdx + 1) % this.logs.length;
                this.collectOrRead(next);
            }
        });
    }

    collectOrRead (idx)
    {
        const log = this.logs[idx];
        this.tweens.killTweensOf(this.hero);
        this.hero.setFlipX(log.x < this.hero.x);
        this.tweens.add({
            targets: this.hero,
            x: log.x - 24,
            duration: 240,
            ease: 'Cubic.easeOut',
            onComplete: () =>
            {
                if (!log.found)
                {
                    log.found = true;
                    log.glow.setAlpha(0);
                    log.item.setAlpha(0.28);
                    log.tag.setColor('#4ade80');
                    this.sparks.explode(16, log.x, 452);
                }
                this.openLog(idx);
            }
        });
    }

    openLog (idx)
    {
        this.openIdx = idx;
        const log = this.logs[idx];
        const foundCount = this.logs.filter((l) => l.found).length;
        this.counterText.setText(`LOGS: ${foundCount} / ${this.logs.length}`);
        this.modalHeader.setText(`▶  COLLECTED ENTRY  •  ${log.id}`);
        this.modalSub.setText(log.title);
        this.modalBody.setText(log.body);
        this.modal.setScale(0.95);
        this.tweens.add({ targets: this.modal, scale: 1, duration: 160, ease: 'Back.easeOut' });
    }

    cycleFound (dir)
    {
        const unlocked = this.logs.map((l, i) => (l.found ? i : -1)).filter((i) => i >= 0);
        if (unlocked.length === 0)
        {
            return;
        }
        const pos = unlocked.indexOf(this.openIdx);
        const nextPos = (pos + dir + unlocked.length) % unlocked.length;
        this.openLog(unlocked[nextPos]);
    }

    update (time, delta)
    {
        const move = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);
        if (move !== 0)
        {
            this.autoDemo = false;
            this.tweens.killTweensOf(this.hero);
            this.hero.x = Phaser.Math.Clamp(this.hero.x + move * 230 * (delta / 1000), 64, 736);
            this.hero.setFlipX(move < 0);
            this.logs.forEach((log, i) =>
            {
                if (!log.found && Math.abs(this.hero.x - log.x) < 40)
                {
                    log.found = true;
                    log.glow.setAlpha(0);
                    log.item.setAlpha(0.28);
                    log.tag.setColor('#4ade80');
                    this.sparks.explode(16, log.x, 452);
                    this.openLog(i);
                }
            });
        }

        //  Animate audio log waveform bars
        this.waveBars.forEach((bar, i) =>
        {
            bar.height = 6 + Math.abs(Math.sin(time * 0.008 + i * 0.7)) * 22;
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b101d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
