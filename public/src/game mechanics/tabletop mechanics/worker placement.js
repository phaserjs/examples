class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.createMeepleTextures();

        this.add.text(400, 26, 'Worker Placement', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Wooden board frame
        const g = this.add.graphics();
        g.fillStyle(0x231a12, 0.92);
        g.fillRoundedRect(44, 58, 712, 412, 16);
        g.lineStyle(3, 0xd4af37, 0.85);
        g.strokeRoundedRect(44, 58, 712, 412, 16);

        //  Player & Rival status panels at top of board
        this.p1Score = 3;
        this.p2Score = 2;
        this.p1Workers = 3;
        this.p2Workers = 3;
        this.autoDemo = true;
        this.busy = false;

        this.p1Hud = this.add.text(72, 70, '', { font: 'bold 16px Arial', fill: '#fb923c' });
        this.p2Hud = this.add.text(728, 70, '', { font: 'bold 16px Arial', fill: '#38bdf8' }).setOrigin(1, 0);
        this.statusText = this.add.text(400, 102, 'Click an open action space to send your worker!', {
            font: 'bold 14px Arial',
            fill: '#fde68a'
        }).setOrigin(0.5, 0);

        //  5 classic worker-placement action spaces (3 top, 2 bottom)
        const defs = [
            { name: 'FARM', reward: '+2 Food', pts: 2, icon: 'Match3_Icon_06', x: 174, y: 208 },
            { name: 'GOLD MINE', reward: '+3 Gold', pts: 3, icon: 'Match3_Icon_28', x: 400, y: 208 },
            { name: 'GEM QUARRY', reward: '+3 Gem', pts: 3, icon: 'Match3_Icon_19', x: 626, y: 208 },
            { name: 'MARKET', reward: '+4 Gold', pts: 4, icon: 'Match3_Icon_21', x: 286, y: 372 },
            { name: 'PALACE', reward: '+5 VP', pts: 5, icon: 'Match3_Icon_17', x: 514, y: 372 }
        ];

        this.spaces = defs.map((d) => this.buildSpace(d));
        this.placedMeeples = [];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 400,
            speed: { min: 50, max: 140 },
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Recall workers button
        const btn = this.add.rectangle(400, 514, 210, 38, 0x16a34a)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 514, 'NEXT ROUND (RECALL)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.recallWorkers();
        });

        this.add.text(400, 570, 'Place limited workers on action spaces — once occupied, rivals are blocked until Next Round', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Pre-occupy 2 spaces so blocking is immediately clear on load
        this.placeWorker(this.spaces[0], 1, true);
        this.placeWorker(this.spaces[1], 2, true);
        this.refreshHUD();

        //  Animate a 3rd worker sliding in during the opening second
        this.time.delayedCall(180, () =>
        {
            if (this.autoDemo)
            {
                this.placeWorker(this.spaces[3], 1, false);
            }
        });

        this.time.addEvent({
            delay: 2200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo || this.busy)
                {
                    return;
                }
                const open = this.spaces.filter((s) => !s.owner);
                if (open.length === 0 || (this.p1Workers === 0 && this.p2Workers === 0))
                {
                    this.recallWorkers();
                }
                else
                {
                    const who = this.p1Workers >= this.p2Workers ? 1 : 2;
                    this.placeWorker(open[0], who, false);
                }
            }
        });
    }

    createMeepleTextures ()
    {
        const draw = (key, fill, stroke) =>
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(fill, 1);
            g.lineStyle(3, stroke, 1);
            g.fillCircle(24, 13, 9);
            g.strokeCircle(24, 13, 9);
            g.fillRoundedRect(10, 22, 28, 24, 8);
            g.strokeRoundedRect(10, 22, 28, 24, 8);
            g.generateTexture(key, 48, 50);
            g.destroy();
        };
        draw('meeple1', 0xf97316, 0xffedd5);
        draw('meeple2', 0x0ea5e9, 0xe0f2fe);
    }

    buildSpace (def)
    {
        const box = this.add.rectangle(def.x, def.y, 194, 132, 0x1e293b, 0.94)
            .setStrokeStyle(3, 0x64748b)
            .setInteractive({ useHandCursor: true });

        this.add.image(def.x - 56, def.y - 24, 'match3', def.icon).setDisplaySize(44, 44);
        this.add.text(def.x + 24, def.y - 34, def.name, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.add.text(def.x + 24, def.y - 12, def.reward, { font: 'bold 14px Arial', fill: '#4ade80' }).setOrigin(0.5);

        const slot = this.add.circle(def.x, def.y + 34, 24, 0x0f172a).setStrokeStyle(2, 0x475569);
        const tag = this.add.text(def.x, def.y + 34, 'OPEN', { font: 'bold 11px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        const space = { ...def, box, slot, tag, owner: 0 };

        box.on('pointerover', () =>
        {
            if (!space.owner)
            {
                box.setStrokeStyle(3, 0xfacc15);
            }
        });
        box.on('pointerout', () =>
        {
            if (!space.owner)
            {
                box.setStrokeStyle(3, 0x64748b);
            }
        });
        box.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.onSpaceClick(space);
        });

        return space;
    }

    onSpaceClick (space)
    {
        if (this.busy)
        {
            return;
        }
        if (space.owner)
        {
            this.statusText.setText(`${space.name} is BLOCKED by ${space.owner === 1 ? 'YOUR' : 'RIVAL'} worker!`).setFill('#f87171');
            this.tweens.add({ targets: space.box, x: space.x + 6, duration: 55, yoyo: true, repeat: 3 });
            return;
        }
        if (this.p1Workers <= 0)
        {
            this.statusText.setText('No workers left! Click NEXT ROUND to recall all workers.').setFill('#fde047');
            return;
        }

        this.placeWorker(space, 1, false);
        this.busy = true;
        this.time.delayedCall(650, () =>
        {
            const open = this.spaces.filter((s) => !s.owner);
            if (open.length > 0 && this.p2Workers > 0)
            {
                this.placeWorker(Phaser.Utils.Array.GetRandom(open), 2, false);
            }
            this.busy = false;
        });
    }

    placeWorker (space, who, instant)
    {
        space.owner = who;
        if (who === 1)
        {
            this.p1Workers--;
            this.p1Score += space.pts;
        }
        else
        {
            this.p2Workers--;
            this.p2Score += space.pts;
        }

        const startX = who === 1 ? 110 : 690;
        const meeple = this.add.image(instant ? space.x : startX, instant ? space.y + 30 : 490, `meeple${who}`).setDepth(10);
        this.placedMeeples.push(meeple);

        space.box.setStrokeStyle(3, who === 1 ? 0xf97316 : 0x38bdf8);
        space.tag.setText('BLOCKED').setY(space.y + 56).setFill('#f87171');

        if (!instant)
        {
            this.tweens.add({
                targets: meeple,
                x: space.x,
                y: space.y + 26,
                duration: 420,
                ease: 'Back.easeOut',
                onComplete: () => this.sparks.explode(12, space.x, space.y + 26)
            });
            this.statusText.setText(`${who === 1 ? 'YOU' : 'RIVAL'} claimed ${space.name} (${space.reward}) — space locked!`).setFill('#4ade80');
        }
        else
        {
            meeple.setY(space.y + 26);
        }

        this.refreshHUD();
    }

    recallWorkers ()
    {
        this.placedMeeples.forEach((m) => m.destroy());
        this.placedMeeples.length = 0;
        this.p1Workers = 3;
        this.p2Workers = 3;
        this.spaces.forEach((s) =>
        {
            s.owner = 0;
            s.box.setStrokeStyle(3, 0x64748b);
            s.tag.setText('OPEN').setY(s.y + 34).setFill('#94a3b8');
        });
        this.statusText.setText('New round! All workers recalled and spaces reopened.').setFill('#fde68a');
        this.refreshHUD();
    }

    refreshHUD ()
    {
        this.p1Hud.setText(`YOU: ${this.p1Score} pts  (${this.p1Workers} left)`);
        this.p2Hud.setText(`RIVAL: ${this.p2Score} pts  (${this.p2Workers} left)`);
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
