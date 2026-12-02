class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grass', 'assets/skies/grass.jpg');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Stylized overworld map terrain
        this.add.image(400, 300, 'grass').setDisplaySize(800, 600).setTint(0x528a56);

        const bg = this.add.graphics();
        //  Coastal water & river
        bg.fillStyle(0x1d4ed8, 0.55);
        bg.fillEllipse(690, 480, 290, 170);
        bg.lineStyle(22, 0x2563eb, 0.5);
        bg.beginPath();
        bg.moveTo(45, 220);
        bg.lineTo(290, 275);
        bg.lineTo(485, 455);
        bg.lineTo(660, 465);
        bg.strokePath();

        //  Mountain silhouettes in northern highlands
        bg.fillStyle(0x334155, 0.85);
        bg.fillTriangle(470, 185, 535, 92, 600, 185);
        bg.fillTriangle(555, 190, 625, 102, 695, 190);
        bg.fillStyle(0xe2e8f0, 0.85);
        bg.fillTriangle(517, 118, 535, 92, 553, 118);
        bg.fillTriangle(606, 126, 625, 102, 644, 126);

        //  Decorative overworld woods
        for (const [ mx, my ] of [ [ 140, 270 ], [ 178, 295 ], [ 460, 395 ], [ 505, 415 ] ])
        {
            this.add.image(mx, my, 'mushroom').setScale(0.45).setAlpha(0.85);
        }

        //  Stage node graph with a branching secret route (1-2 -> ★ SECRET -> 1-4)
        this.nodes = [
            { id: '1-1', name: '1-1 Green Hill', x: 96, y: 410, cleared: true, neighbors: [ 1 ] },
            { id: '1-2', name: '1-2 River Fork', x: 228, y: 335, cleared: true, neighbors: [ 0, 2, 3 ] },
            { id: '★', name: 'Secret Star Isle', x: 365, y: 192, secret: true, cleared: false, neighbors: [ 1, 4 ] },
            { id: '1-3', name: '1-3 Stone Bridge', x: 375, y: 415, cleared: false, neighbors: [ 1, 4 ] },
            { id: '1-4', name: '1-4 Ridge Pass', x: 525, y: 300, cleared: false, neighbors: [ 2, 3, 5 ] },
            { id: '1-5', name: '1-5 Sky Fortress', x: 682, y: 245, boss: true, cleared: false, neighbors: [ 4 ] }
        ];

        //  Draw dashed overworld roads connecting stage nodes
        const roads = this.add.graphics();
        const edges = [ [ 0, 1 ], [ 1, 2 ], [ 1, 3 ], [ 2, 4 ], [ 3, 4 ], [ 4, 5 ] ];
        for (const [ aIdx, bIdx ] of edges)
        {
            const a = this.nodes[aIdx];
            const b = this.nodes[bIdx];
            const isBranch = a.secret || b.secret;
            roads.lineStyle(4, isBranch ? 0xfbbf24 : 0xfef3c7, 0.85);
            const steps = 12;
            for (let s = 0; s < steps; s += 2)
            {
                const t1 = s / steps;
                const t2 = (s + 1) / steps;
                roads.lineBetween(
                    Phaser.Math.Linear(a.x, b.x, t1),
                    Phaser.Math.Linear(a.y, b.y, t1),
                    Phaser.Math.Linear(a.x, b.x, t2),
                    Phaser.Math.Linear(a.y, b.y, t2)
                );
            }
        }

        this.sparkles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 30, max: 110 },
            scale: { start: 0.36, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        //  Render interactive map nodes
        for (let i = 0; i < this.nodes.length; i++)
        {
            const n = this.nodes[i];
            const r = n.boss ? 26 : 21;
            n.dot = this.add.circle(n.x, n.y, r, 0x1e293b)
                .setStrokeStyle(3.5, 0xfef3c7)
                .setDepth(5)
                .setInteractive({ useHandCursor: true });

            if (n.boss)
            {
                this.add.image(n.x, n.y, 'ufo').setScale(1.45).setDepth(6);
            }
            else if (n.secret)
            {
                this.add.image(n.x, n.y, 'star').setScale(0.32).setDepth(6);
            }
            else
            {
                this.add.text(n.x, n.y, n.id, {
                    fontFamily: 'monospace',
                    fontSize: '13px',
                    fontStyle: 'bold',
                    color: '#ffffff'
                }).setOrigin(0.5).setDepth(6);
            }

            this.add.text(n.x, n.y + 34, n.name, {
                fontFamily: 'Arial',
                fontSize: '12px',
                fontStyle: 'bold',
                color: n.secret ? '#fde047' : '#ffffff',
                backgroundColor: '#0b1812cc',
                padding: { x: 6, y: 2 }
            }).setOrigin(0.5).setDepth(7);

            n.dot.on('pointerdown', () =>
            {
                this.manual = true;
                this.moveToNode(i);
            });
        }

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'player', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('player', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.currentIdx = 1;
        this.moving = false;
        this.manual = false;
        this.nodeQueue = [];
        this.player = this.add.sprite(this.nodes[1].x, this.nodes[1].y - 26, 'player', 4)
            .setScale(1.1).setDepth(10);

        //  Header, Stage Select card & Footer
        this.add.text(400, 26, 'World Map / Level Select', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0b1c12',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.infoCard = this.add.text(400, 66, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#fde047',
            backgroundColor: '#0b1812dd',
            padding: { x: 14, y: 5 }
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click any map node (or press Space to clear stage)  |  Notice the branching ★ Secret path', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manual = true;
            this.clearNode(this.currentIdx);
        });

        this.refreshNodes();

        //  Auto-demo: travel up the golden secret fork right away so player is mid-path at ~700ms
        this.demoPath = [ 2, 4, 5, 4, 3, 1 ];
        this.demoStep = 0;
        this.moveToNode(2);
    }

    refreshNodes ()
    {
        for (let i = 0; i < this.nodes.length; i++)
        {
            const n = this.nodes[i];
            const fill = n.cleared ? 0x16a34a : (n.secret ? 0xb45309 : (n.boss ? 0x991b1b : 0x1e293b));
            const stroke = i === this.currentIdx ? 0x38bdf8 : (n.secret ? 0xfde047 : 0xfef3c7);
            n.dot.setFillStyle(fill).setStrokeStyle(i === this.currentIdx ? 4.5 : 3, stroke);
        }
        const cur = this.nodes[this.currentIdx];
        const tag = cur.cleared ? 'CLEARED' : (cur.secret ? 'BRANCH STAGE' : 'UNPLAYED');
        this.infoCard.setText(`SELECTED: ${cur.name}  [${tag}]`);
    }

    clearNode (idx)
    {
        const n = this.nodes[idx];
        n.cleared = true;
        this.sparkles.explode(14, n.x, n.y);
        this.refreshNodes();
    }

    findNodePath (fromIdx, toIdx)
    {
        const q = [ fromIdx ];
        const prev = { [fromIdx]: null };

        while (q.length > 0)
        {
            const cur = q.shift();
            if (cur === toIdx) break;
            for (const nxt of this.nodes[cur].neighbors)
            {
                if (!(nxt in prev))
                {
                    prev[nxt] = cur;
                    q.push(nxt);
                }
            }
        }

        const out = [];
        let cur = toIdx;
        if (!(cur in prev)) return out;
        while (prev[cur] !== null)
        {
            out.unshift(cur);
            cur = prev[cur];
        }
        return out;
    }

    moveToNode (targetIdx)
    {
        if (this.moving || targetIdx === this.currentIdx) return;

        const path = this.findNodePath(this.currentIdx, targetIdx);
        if (path.length === 0) return;

        this.nodeQueue = path;
        this.stepNodeQueue(path.length === 1 ? 1200 : 520);
    }

    stepNodeQueue (stepDuration)
    {
        if (this.nodeQueue.length === 0)
        {
            this.moving = false;
            this.player.anims.play('dude-turn', true);
            this.clearNode(this.currentIdx);

            if (!this.manual)
            {
                this.time.delayedCall(600, () =>
                {
                    if (!this.manual)
                    {
                        this.demoStep = (this.demoStep + 1) % this.demoPath.length;
                        this.moveToNode(this.demoPath[this.demoStep]);
                    }
                });
            }
            return;
        }

        this.moving = true;
        const nextIdx = this.nodeQueue.shift();
        const dest = this.nodes[nextIdx];
        const finalDest = this.nodeQueue.length > 0
            ? this.nodes[this.nodeQueue[this.nodeQueue.length - 1]]
            : dest;

        this.infoCard.setText(`TRAVELING → ${finalDest.name}...`);

        const dx = dest.x - this.player.x;
        if (dx < -4)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (dx > 4)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn', true);
        }

        this.tweens.add({
            targets: this.player,
            x: dest.x,
            y: dest.y - 26,
            duration: stepDuration,
            ease: 'Sine.InOut',
            onComplete: () =>
            {
                this.currentIdx = nextIdx;
                this.stepNodeQueue(stepDuration);
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1f3a25',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
