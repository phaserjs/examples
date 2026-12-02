class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x28365c);

        this.linkGfx = this.add.graphics().setDepth(2);
        this.waveGfx = this.add.graphics().setDepth(8);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'blue', 'green' ],
            speed: { min: 60, max: 190 },
            scale: { start: 0.5, end: 0 },
            lifespan: 550,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        this.add.text(400, 28, 'Chain Reactions', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#0b0e1c', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.chainBadge = this.add.text(725, 86, 'CHAIN x0', {
            fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold',
            color: '#facc15', stroke: '#422006', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        const resetBtn = this.add.text(755, 28, 'Reset', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#0284c7', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setDepth(20).setInteractive({ useHandCursor: true });

        resetBtn.on('pointerdown', () =>
        {
            this.manual = true;
            this.buildCluster();
        });

        this.add.text(400, 568, 'Click any jelly to spark a shockwave  |  Expanding rings detonate neighbors in a cascade', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.radius = 128;
        this.nodes = [];
        this.waves = [];
        this.chain = 0;
        this.manual = false;

        this.buildCluster();

        //  Auto-trigger the leftmost starter jelly immediately so shockwaves & chain multiplier shine on load
        this.detonate(this.nodes[0]);
    }

    buildCluster ()
    {
        this.nodes.forEach((n) => n.spr.destroy());
        this.nodes = [];
        this.waves = [];
        this.chain = 0;
        this.chainBadge.setText('CHAIN x0').setScale(1);

        //  Designed constellation with a main 8-node spine plus side branches
        const coords = [
            [ 115, 320 ], [ 210, 235 ], [ 305, 325 ], [ 400, 225 ],
            [ 495, 325 ], [ 590, 235 ], [ 685, 315 ], [ 210, 415 ],
            [ 400, 425 ], [ 590, 415 ], [ 305, 160 ], [ 495, 160 ]
        ];

        coords.forEach(([ x, y ], idx) =>
        {
            const frame = `NoShadow/Jelly${(idx % 6) + 1}`;
            const spr = this.add.image(x, y, 'jellies', frame)
                .setScale(0.19)
                .setInteractive({ useHandCursor: true })
                .setDepth(6);

            const node = { x, y, spr, popped: false };
            spr.on('pointerdown', () =>
            {
                this.manual = true;
                if (!node.popped) this.detonate(node);
            });
            this.nodes.push(node);
        });

        this.drawLinks();
    }

    drawLinks ()
    {
        this.linkGfx.clear();
        this.linkGfx.lineStyle(2.5, 0x60a5fa, 0.45);

        for (let i = 0; i < this.nodes.length; i++)
        {
            for (let j = i + 1; j < this.nodes.length; j++)
            {
                const a = this.nodes[i];
                const b = this.nodes[j];
                if (!a.popped && !b.popped && Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) <= this.radius)
                {
                    this.linkGfx.lineBetween(a.x, a.y, b.x, b.y);
                }
            }
        }
    }

    detonate (node)
    {
        if (node.popped) return;
        node.popped = true;
        this.chain++;

        this.chainBadge.setText(`CHAIN x${this.chain}`);
        this.tweens.add({ targets: this.chainBadge, scale: { from: 1.35, to: 1 }, duration: 220, ease: 'Back.easeOut' });

        this.burst.explode(16, node.x, node.y);
        this.tweens.add({ targets: node.spr, scale: 0, alpha: 0, duration: 240, ease: 'Back.easeIn' });

        //  Floating multiplier popup at each detonation point
        const pop = this.add.text(node.x, node.y - 10, `x${this.chain}`, {
            fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold',
            color: '#fef08a', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(16);
        this.tweens.add({
            targets: pop, y: node.y - 52, alpha: 0, duration: 700, ease: 'Quad.easeOut',
            onComplete: () => pop.destroy()
        });

        const wave = { x: node.x, y: node.y, r: 16, maxR: this.radius, alpha: 1 };
        this.waves.push(wave);
        this.tweens.add({
            targets: wave,
            r: this.radius,
            alpha: 0,
            duration: 900,
            ease: 'Quad.easeOut',
            onComplete: () =>
            {
                const idx = this.waves.indexOf(wave);
                if (idx >= 0) this.waves.splice(idx, 1);
            }
        });

        //  Cascade into any neighbor within blast radius after a staggered beat
        for (const other of this.nodes)
        {
            if (!other.popped && Phaser.Math.Distance.Between(node.x, node.y, other.x, other.y) <= this.radius)
            {
                this.time.delayedCall(155, () => this.detonate(other));
            }
        }

        this.drawLinks();

        //  If all nodes cleared in auto-demo mode, rebuild and loop after a short pause
        if (!this.manual && this.nodes.every((n) => n.popped))
        {
            this.time.delayedCall(1400, () =>
            {
                if (!this.manual)
                {
                    this.buildCluster();
                    this.time.delayedCall(350, () =>
                    {
                        if (!this.manual && this.nodes[0]) this.detonate(this.nodes[0]);
                    });
                }
            });
        }
    }

    update ()
    {
        this.waveGfx.clear();
        for (const w of this.waves)
        {
            this.waveGfx.lineStyle(5, 0xfacc15, w.alpha);
            this.waveGfx.strokeCircle(w.x, w.y, w.r);
            this.waveGfx.fillStyle(0xf59e0b, w.alpha * 0.2);
            this.waveGfx.fillCircle(w.x, w.y, w.r);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1024',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
