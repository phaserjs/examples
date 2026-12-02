class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('skull', 'assets/sprites/skull.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 232, 748, 304, 0x0b1120, 0.86).setStrokeStyle(2, 0x334155);

        this.add.text(400, 26, 'Multiple Endings', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        this.counterText = this.add.text(400, 62, 'ENDINGS UNLOCKED: 1 / 3', {
            fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        //  Branching narrative tree graph
        this.graphGfx = this.add.graphics();
        this.startPos = { x: 86, y: 232 };
        this.forkPos = { x: 256, y: 232 };
        this.midNodes = [ { x: 416, y: 146 }, { x: 416, y: 232 }, { x: 416, y: 318 } ];

        this.endings = [
            {
                id: 'good', title: 'ENDING A: HEROIC DAWN', sub: 'Mercy + Oath Kept',
                epilogue: 'Ending A Unlocked: You saved the realm and earned eternal peace!',
                x: 626, y: 146, color: 0x4ade80, hex: '#4ade80', icon: 'star', iconScale: 0.36, unlocked: true
            },
            {
                id: 'secret', title: 'ENDING B: SECRET CHRONO', sub: 'Mercy + Relic Seal',
                epilogue: 'Ending B Unlocked: You discovered the hidden timeline & true ending!',
                x: 626, y: 232, color: 0xfacc15, hex: '#fde047', icon: 'diamond', iconScale: 1.05, unlocked: false
            },
            {
                id: 'bad', title: 'ENDING C: FALLEN THRONE', sub: 'Ruthless Conquest',
                epilogue: 'Ending C Unlocked: Power consumed the kingdom in eternal night.',
                x: 626, y: 318, color: 0xf87171, hex: '#f87171', icon: 'skull', iconScale: 1.85, unlocked: false
            }
        ];

        //  Start and Fork nodes
        this.add.circle(this.startPos.x, this.startPos.y, 18, 0x38bdf8).setStrokeStyle(3, 0xffffff).setDepth(4);
        this.add.text(this.startPos.x, this.startPos.y + 30, 'START', {
            fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#93c5fd'
        }).setOrigin(0.5);

        this.add.circle(this.forkPos.x, this.forkPos.y, 16, 0x1e293b).setStrokeStyle(3, 0xfde047).setDepth(4);
        this.add.text(this.forkPos.x, this.forkPos.y + 30, 'KEY CHOICE', {
            fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        //  Ending cards on right side of graph
        this.endCards = this.endings.map((e, idx) =>
        {
            const card = this.add.rectangle(e.x, e.y, 260, 66, 0x111827, 0.96)
                .setStrokeStyle(2.5, e.color, 0.85).setInteractive({ useHandCursor: true }).setDepth(4);
            const icon = this.add.image(e.x - 102, e.y, e.icon).setScale(e.iconScale).setDepth(5);
            const title = this.add.text(e.x - 74, e.y - 12, e.title, {
                fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: e.hex
            }).setOrigin(0, 0.5).setDepth(5);
            const badge = this.add.text(e.x - 74, e.y + 12, e.unlocked ? '✓ UNLOCKED' : e.sub, {
                fontFamily: 'monospace', fontSize: '11px', color: '#cbd5e1'
            }).setOrigin(0, 0.5).setDepth(5);

            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.runEnding(idx);
            });
            return { card, icon, title, badge };
        });

        this.hero = this.add.image(this.startPos.x, this.startPos.y, 'monsters', 'hero-ranger').setScale(0.38).setDepth(10);
        this.pulseRing = this.add.circle(626, 232, 42, 0xfacc15, 0.14).setStrokeStyle(3, 0xfacc15).setDepth(3).setVisible(false);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'red' ], lifespan: 480, speed: { min: 55, max: 150 },
            scale: { start: 0.4, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(12);

        //  Bottom Epilogue banner & Ending path buttons
        this.epilogueBox = this.add.rectangle(400, 424, 748, 46, 0x162033, 0.95).setStrokeStyle(2, 0xfacc15);
        this.epilogueText = this.add.text(400, 424, 'Choose a decision branch below to unlock all 3 endings!', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#fef08a'
        }).setOrigin(0.5);

        const btns = [
            { label: 'PLAY PATH A (HEROIC)', color: 0x15803d, stroke: 0x4ade80, idx: 0 },
            { label: 'PLAY PATH B (SECRET)', color: 0x854d0e, stroke: 0xfacc15, idx: 1 },
            { label: 'PLAY PATH C (FALLEN)', color: 0x991b1b, stroke: 0xf87171, idx: 2 }
        ];
        btns.forEach((b, i) =>
        {
            const bx = 152 + i * 248;
            const rect = this.add.rectangle(bx, 494, 224, 44, b.color)
                .setStrokeStyle(2, b.stroke).setInteractive({ useHandCursor: true });
            this.add.text(bx, 494, b.label, {
                fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#ffffff'
            }).setOrigin(0.5);
            rect.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.runEnding(b.idx);
            });
        });

        this.add.text(400, 568, 'Click any Path button or Ending card to traverse that story branch and unlock its ending', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.activeIdx = 1;
        this.autoDemo = true;
        this.drawGraph(1);

        //  Auto-demo runs the golden Secret Ending immediately so thumbnail captures unlock burst at ~700ms
        this.runEnding(1);

        this.time.addEvent({
            delay: 2800,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.runEnding((this.activeIdx + 1) % 3);
            }
        });
    }

    drawGraph (highlightIdx)
    {
        this.graphGfx.clear();
        this.endings.forEach((e, i) =>
        {
            const active = i === highlightIdx;
            const mid = this.midNodes[i];
            this.graphGfx.lineStyle(active ? 5 : 2.5, active ? e.color : 0x475569, active ? 1 : 0.7);
            this.graphGfx.lineBetween(this.startPos.x, this.startPos.y, this.forkPos.x, this.forkPos.y);
            this.graphGfx.lineBetween(this.forkPos.x, this.forkPos.y, mid.x, mid.y);
            this.graphGfx.lineBetween(mid.x, mid.y, e.x - 130, e.y);
            this.graphGfx.fillStyle(active ? e.color : 0x334155, 1);
            this.graphGfx.fillCircle(mid.x, mid.y, active ? 8 : 6);
        });
    }

    runEnding (idx)
    {
        this.activeIdx = idx;
        const e = this.endings[idx];
        const mid = this.midNodes[idx];
        this.drawGraph(idx);
        this.tweens.killTweensOf(this.hero);
        this.hero.setPosition(this.startPos.x, this.startPos.y);

        this.tweens.chain({
            targets: this.hero,
            tweens: [
                { x: this.forkPos.x, y: this.forkPos.y, duration: 110, ease: 'Sine.easeInOut' },
                { x: mid.x, y: mid.y, duration: 110, ease: 'Sine.easeInOut' },
                {
                    x: e.x - 140, y: e.y, duration: 110, ease: 'Cubic.easeOut',
                    onComplete: () =>
                    {
                        e.unlocked = true;
                        const unlockedCount = this.endings.filter((item) => item.unlocked).length;
                        this.counterText.setText(`ENDINGS UNLOCKED: ${unlockedCount} / 3`);
                        this.endCards[idx].badge.setText('✓ UNLOCKED').setColor(e.hex);
                        this.epilogueBox.setStrokeStyle(2.5, e.color);
                        this.epilogueText.setText(e.epilogue).setColor(e.hex);
                        this.pulseRing.setPosition(e.x - 102, e.y).setStrokeStyle(3, e.color).setVisible(true);
                        this.sparks.explode(16, e.x - 102, e.y);
                    }
                }
            ]
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1120',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
