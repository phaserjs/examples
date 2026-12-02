class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 502, 800, 126, 0x1e293b, 0.94).setStrokeStyle(3, 0x475569);

        this.add.text(400, 26, 'Knowledge-Gated Progress', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        //  Key concept badge: no items or powerups are ever unlocked
        this.add.rectangle(206, 74, 344, 30, 0x0f172a, 0.9).setStrokeStyle(1.5, 0x38bdf8);
        this.add.text(206, 74, 'ITEMS: NONE (0)   |   SAME TOOLS, NEW INSIGHT', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#7dd3fc'
        }).setOrigin(0.5);

        //  Ancient Mural on the left — teaches the rune sequence in-world
        this.add.rectangle(116, 314, 152, 224, 0x292524, 0.95).setStrokeStyle(3, 0x78716c);
        this.add.text(116, 222, 'ANCIENT MURAL', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#d6d3d1'
        }).setOrigin(0.5);

        this.muralRunes = this.add.text(116, 294, '▲   ●   ■', {
            fontFamily: 'Arial', fontSize: '28px', fontStyle: 'bold', color: '#facc15'
        }).setOrigin(0.5).setAlpha(0.28);

        this.muralHint = this.add.text(116, 346, 'Click to inspect\nweathered carvings', {
            fontFamily: 'Arial', fontSize: '12px', color: '#a8a29e', align: 'center'
        }).setOrigin(0.5);

        const inspectBtn = this.add.rectangle(116, 396, 126, 28, 0x475569)
            .setStrokeStyle(1.5, 0xfacc15).setInteractive({ useHandCursor: true });
        this.add.text(116, 396, 'INSPECT MURAL', { fontFamily: 'Arial', fontSize: '11px', fontStyle: 'bold', color: '#fef08a' }).setOrigin(0.5);
        inspectBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.revealMural();
        });

        //  Sanctuary goal behind the sealed gate
        this.sanctuaryGlow = this.add.circle(706, 368, 56, 0xfacc15, 0.22);
        this.goalStar = this.add.image(706, 368, 'star').setScale(0.75);
        this.tweens.add({ targets: this.goalStar, y: 356, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.add.text(706, 424, 'SANCTUARY', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        //  Heavy Ancient Rune Gate (works from second 1 if you already know the code!)
        this.add.rectangle(574, 214, 152, 46, 0x0f172a, 0.92).setStrokeStyle(2, 0x64748b);
        this.gateSockets = [ '▲', '●', '■' ].map((sym, i) =>
            this.add.text(534 + i * 40, 214, sym, {
                fontFamily: 'Arial', fontSize: '26px', fontStyle: 'bold', color: '#475569'
            }).setOrigin(0.5)
        );

        this.gateDoor = this.add.rectangle(574, 344, 42, 192, 0x64748b)
            .setStrokeStyle(3, 0xcbd5e1).setDepth(7);

        //  Hero character + floating insight bubble
        this.hero = this.add.image(252, 380, 'monsters', 'scout').setScale(0.78).setDepth(8);
        this.bubble = this.add.text(252, 300, '?', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#facc15', stroke: '#000000', strokeThickness: 5
        }).setOrigin(0.5).setDepth(12);

        //  Interactive rune dial buttons (always usable — no artificial flag locks them!)
        this.add.text(370, 464, 'ENTER RUNE CODE ON GATE:', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#e2e8f0'
        }).setOrigin(0.5);

        [ '▲', '●', '■', '◆' ].forEach((sym, i) =>
        {
            const bx = 262 + i * 72;
            const btn = this.add.rectangle(bx, 506, 58, 42, 0x1e3a5f)
                .setStrokeStyle(2, 0x38bdf8).setInteractive({ useHandCursor: true }).setDepth(15);
            this.add.text(bx, 506, sym, { fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#ffffff' })
                .setOrigin(0.5).setDepth(16);

            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.pressRune(sym);
            });
        });

        //  Reset Gate button (lets player test opening immediately with their retained knowledge!)
        const resetBtn = this.add.rectangle(676, 506, 152, 38, 0x334155)
            .setStrokeStyle(2, 0x94a3b8).setInteractive({ useHandCursor: true }).setDepth(15);
        this.add.text(676, 506, 'RESET GATE', { fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#ffffff' })
            .setOrigin(0.5).setDepth(16);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetGate(false);
        });

        this.statusBanner = this.add.text(574, 74, 'ENTER CODE ANYTIME — IF YOU KNOW IT!', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#fde047', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow' ], lifespan: 340, speed: { min: 45, max: 120 },
            scale: { start: 0.24, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(14);

        this.add.text(400, 572, 'Inspect the mural to learn the code — or Reset and enter ▲ ● ■ immediately without reading it again!', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.secret = [ '▲', '●', '■' ];
        this.entered = [];
        this.gateOpen = false;
        this.autoDemo = true;

        //  Pre-seed mural deciphered + 2 runes lit cleanly, completing 3rd rune at 550ms
        this.revealMural();
        this.pressRune('▲', true);
        this.pressRune('●', true);
        this.hero.x = 468;
        this.bubble.setPosition(468, 300).setText('!  ▲ ● ■').setColor('#4ade80');

        this.time.delayedCall(520, () =>
        {
            if (this.autoDemo)
            {
                this.pressRune('■');
            }
        });

        this.time.addEvent({
            delay: 4200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.resetGate(true);
                this.time.delayedCall(750, () => this.autoDemo && this.revealMural());
                this.time.delayedCall(1500, () => this.autoDemo && this.pressRune('▲'));
                this.time.delayedCall(1950, () => this.autoDemo && this.pressRune('●'));
                this.time.delayedCall(2400, () => this.autoDemo && this.pressRune('■'));
            }
        });
    }

    revealMural ()
    {
        this.muralRunes.setAlpha(1);
        this.muralHint.setText('INSIGHT GAINED:\nPress ▲ → ● → ■').setColor('#fde047');
        this.bubble.setText('!  ▲ ● ■').setColor('#fde047');
        this.tweens.add({ targets: [ this.hero, this.bubble ], x: 468, duration: 500, ease: 'Sine.easeInOut' });
    }

    pressRune (sym, silent)
    {
        if (this.gateOpen)
        {
            return;
        }
        const step = this.entered.length;
        if (sym === this.secret[step])
        {
            this.entered.push(sym);
            this.gateSockets[step].setColor('#4ade80');
            if (!silent)
            {
                this.sparks.explode(8, 534 + step * 40, 214);
            }

            if (this.entered.length === this.secret.length)
            {
                this.openGate();
            }
            else
            {
                this.statusBanner.setText(`RUNE ${step + 1}/3 ACCEPTED!`).setColor('#4ade80');
            }
        }
        else
        {
            this.entered = [];
            this.gateSockets.forEach((t) => t.setColor('#475569'));
            this.statusBanner.setText('WRONG SEQUENCE — TRY AGAIN!').setColor('#f87171');
            this.cameras.main.shake(110, 0.007);
        }
    }

    openGate ()
    {
        this.gateOpen = true;
        this.statusBanner.setText('✓ GATE OPENED BY KNOWLEDGE ALONE!').setColor('#4ade80');
        this.bubble.setText('✓').setColor('#4ade80');
        this.sparks.explode(22, 574, 320);

        this.tweens.add({ targets: this.gateDoor, y: 150, alpha: 0.25, duration: 520, ease: 'Cubic.easeOut' });
        this.tweens.add({ targets: this.hero, x: 656, duration: 680, delay: 160, ease: 'Cubic.easeOut' });
        this.tweens.add({ targets: this.bubble, x: 656, duration: 680, delay: 160, ease: 'Cubic.easeOut' });
    }

    resetGate (hideMural)
    {
        this.gateOpen = false;
        this.entered = [];
        this.gateSockets.forEach((t) => t.setColor('#475569'));
        this.tweens.killTweensOf([ this.gateDoor, this.hero, this.bubble ]);
        this.gateDoor.setPosition(574, 344).setAlpha(1);
        this.hero.setPosition(hideMural ? 225 : 440, 380);
        this.bubble.setPosition(this.hero.x, 300).setText(hideMural ? '?' : '▲ ● ■').setColor('#facc15');
        this.statusBanner.setText(hideMural ? 'SEALED GATE — NO KEY EXISTS!' : 'GATE RESET — YOU ALREADY KNOW THE CODE!').setColor('#fde047');

        if (hideMural)
        {
            this.muralRunes.setAlpha(0.28);
            this.muralHint.setText('Click to inspect\nweathered carvings').setColor('#a8a29e');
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
