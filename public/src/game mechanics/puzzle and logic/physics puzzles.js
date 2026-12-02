class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('plank', 'assets/sprites/platform.png');
        this.load.image('ball', 'assets/sprites/wizball.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 560, 800, 80, 0x3f6212).setDepth(2);
        this.add.rectangle(400, 524, 800, 10, 0x65a30d).setDepth(3);

        //  Static Matter ground & walls
        this.matter.add.rectangle(400, 560, 840, 80, { isStatic: true, friction: 0.9 });
        this.matter.add.rectangle(815, 300, 30, 600, { isStatic: true });

        //  Slingshot fork visual on left
        this.anchor = { x: 155, y: 425 };
        this.add.rectangle(155, 478, 16, 95, 0x78350f).setStrokeStyle(2, 0x451a03).setDepth(4);
        this.add.circle(155, 425, 9, 0x92400e).setStrokeStyle(2, 0xfef3c7).setDepth(5);

        this.slingGfx = this.add.graphics().setDepth(9);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 60, max: 180 },
            scale: { start: 0.45, end: 0 },
            lifespan: 500,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        this.add.text(400, 28, 'Physics Puzzles', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#0f172a', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.hudText = this.add.text(400, 66, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold',
            color: '#fef08a', stroke: '#0f172a', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        const resetBtn = this.add.text(740, 28, 'Reset Tower', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#b45309', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setDepth(20).setInteractive({ useHandCursor: true });
        resetBtn.on('pointerdown', () => { this.manual = true; this.buildPuzzle(); });

        this.add.text(400, 568, 'Drag & release the slingshot orb to launch into the Matter.js tower and topple the slimes!', {
            fontFamily: 'Arial', fontSize: '14px', color: '#ffffff', stroke: '#0f172a', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.towerBodies = [];
        this.slimes = [];
        this.projectile = null;
        this.dragging = false;
        this.pullPos = { x: this.anchor.x, y: this.anchor.y };
        this.trail = [];
        this.manual = false;

        this.buildPuzzle();

        //  Slingshot drag interaction
        this.input.on('pointerdown', (p) =>
        {
            if (Phaser.Math.Distance.Between(p.x, p.y, this.anchor.x, this.anchor.y) < 95)
            {
                this.manual = true;
                this.dragging = true;
                this.updatePull(p.x, p.y);
            }
        });
        this.input.on('pointermove', (p) => { if (this.dragging) this.updatePull(p.x, p.y); });
        this.input.on('pointerup', () =>
        {
            if (!this.dragging) return;
            this.dragging = false;
            this.fireShot((this.anchor.x - this.pullPos.x) * 0.21, (this.anchor.y - this.pullPos.y) * 0.21);
        });

        //  Auto-demo launches an arched strike right away straight into the middle of the wooden tower!
        this.fireShot(13.2, -5.6);

        this.time.addEvent({
            delay: 4600,
            loop: true,
            callback: () =>
            {
                if (this.manual) return;
                this.buildPuzzle();
                this.time.delayedCall(220, () => { if (!this.manual) this.fireShot(13.2, -5.6); });
            }
        });
    }

    updatePull (x, y)
    {
        const dx = x - this.anchor.x;
        const dy = y - this.anchor.y;
        const dist = Math.min(95, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);
        this.pullPos.x = this.anchor.x + Math.cos(ang) * dist;
        this.pullPos.y = this.anchor.y + Math.sin(ang) * dist;
    }

    buildPuzzle ()
    {
        this.towerBodies.forEach((b) => b.destroy());
        this.slimes.forEach((s) => { if (s.active) s.destroy(); });
        if (this.projectile && this.projectile.active) this.projectile.destroy();

        this.towerBodies = [];
        this.slimes = [];
        this.projectile = null;
        this.trail = [];

        const addCrate = (x, y) =>
        {
            const c = this.matter.add.image(x, y, 'crate', null, { density: 0.002, friction: 0.65, restitution: 0.1 })
                .setDisplaySize(48, 48).setDepth(6);
            this.towerBodies.push(c);
        };
        const addPlank = (x, y, w) =>
        {
            const p = this.matter.add.image(x, y, 'plank', null, { density: 0.0018, friction: 0.7, restitution: 0.1 })
                .setDisplaySize(w, 16).setTint(0xd97706).setDepth(6);
            this.towerBodies.push(p);
        };
        const addSlime = (x, y) =>
        {
            const s = this.matter.add.image(x, y, 'slime', null, { shape: 'circle', density: 0.0015, restitution: 0.35 })
                .setDisplaySize(38, 38).setDepth(7);
            s.popped = false;
            this.slimes.push(s);
        };

        //  Two-story timber & crate fortress
        addCrate(520, 494); addCrate(630, 494);
        addCrate(520, 444); addCrate(630, 444);
        addPlank(575, 410, 168);
        addCrate(540, 376); addCrate(610, 376);
        addPlank(575, 342, 128);

        //  Three target slimes nested inside and atop the tower
        addSlime(575, 496);
        addSlime(575, 382);
        addSlime(575, 314);
        this.refreshHud();
    }

    fireShot (vx, vy)
    {
        if (this.projectile && this.projectile.active) this.projectile.destroy();
        this.trail = [ { x: this.anchor.x, y: this.anchor.y } ];
        this.projectile = this.matter.add.image(this.anchor.x, this.anchor.y, 'ball', null, {
            shape: 'circle', density: 0.016, restitution: 0.45, frictionAir: 0.002
        }).setDisplaySize(36, 36).setDepth(10);
        this.projectile.setVelocity(vx, vy);
    }

    refreshHud ()
    {
        const left = this.slimes.filter((s) => !s.popped).length;
        this.hudText.setText(left === 0
            ? 'TOWER DEMOLISHED — ALL TARGETS CLEARED!'
            : `TARGETS REMAINING: ${left} / ${this.slimes.length}`);
    }

    update ()
    {
        const g = this.slingGfx;
        g.clear();

        if (this.dragging)
        {
            //  Rubber bands & dotted predicted trajectory arc
            g.lineStyle(5, 0x7c2d12, 1);
            g.lineBetween(this.anchor.x - 6, this.anchor.y, this.pullPos.x, this.pullPos.y);
            g.lineBetween(this.anchor.x + 6, this.anchor.y, this.pullPos.x, this.pullPos.y);
            g.fillStyle(0xef4444, 1);
            g.fillCircle(this.pullPos.x, this.pullPos.y, 15);

            const vx = (this.anchor.x - this.pullPos.x) * 0.21;
            const vy = (this.anchor.y - this.pullPos.y) * 0.21;
            g.fillStyle(0xffffff, 0.85);
            for (let i = 1; i <= 14; i++)
            {
                const px = this.anchor.x + vx * i * 2.2;
                const py = this.anchor.y + vy * i * 2.2 + 0.5 * 0.27 * (i * 2.2) * (i * 2.2);
                g.fillCircle(px, py, Math.max(2, 5 - i * 0.25));
            }
        }
        else if (this.projectile && this.projectile.active)
        {
            if (this.trail.length < 36 && this.projectile.x < 780)
            {
                const last = this.trail[this.trail.length - 1];
                if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.projectile.x, this.projectile.y) > 18)
                {
                    this.trail.push({ x: this.projectile.x, y: this.projectile.y });
                }
            }
            g.fillStyle(0xffffff, 0.75);
            for (const p of this.trail) g.fillCircle(p.x, p.y, 3.5);
        }

        //  Pop slimes when knocked strongly or thrown off the tower
        let changed = false;
        for (const s of this.slimes)
        {
            if (s.popped || !s.active || !s.body) continue;
            const spd = Math.hypot(s.body.velocity.x, s.body.velocity.y);
            if (spd > 5.2 || s.x > 740 || s.y > 540)
            {
                s.popped = true;
                this.burst.explode(16, s.x, s.y);
                s.destroy();
                changed = true;
            }
        }
        if (changed) this.refreshHud();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1e3a5f',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: { gravity: { y: 1.0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
