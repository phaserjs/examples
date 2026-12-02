class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('orb', 'assets/sprites/shinyball.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x2a354d);

        //  Clean sci-fi test chamber platforms & floor
        this.add.rectangle(400, 306, 736, 424, 0x0f172a, 0.55).setStrokeStyle(3, 0x475569);
        this.platforms = this.physics.add.staticGroup();

        const floor = this.add.rectangle(400, 504, 736, 28, 0x334155).setStrokeStyle(2, 0x64748b);
        const leftLedge = this.add.rectangle(110, 412, 150, 22, 0x334155).setStrokeStyle(2, 0x64748b);
        const rightLedge = this.add.rectangle(675, 420, 175, 22, 0x334155).setStrokeStyle(2, 0x64748b);
        this.physics.add.existing(floor, true);
        this.physics.add.existing(leftLedge, true);
        this.physics.add.existing(rightLedge, true);
        this.platforms.addMultiple([ floor, leftLedge, rightLedge ]);

        //  Target star across the gap (reachable by exiting the high Orange Portal!)
        this.targetStar = this.add.image(675, 365, 'star').setScale(0.55).setDepth(6);
        this.tweens.add({ targets: this.targetStar, y: 353, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

        //  Linked Blue (entry) & Orange (exit) portals
        this.portalA = { x: 245, y: 392, color: 0x22d3ee, label: 'BLUE' };
        this.portalB = { x: 470, y: 205, color: 0xf97316, label: 'ORANGE' };
        this.placing = 'A';
        this.cooldown = 0;

        this.portalGfx = this.add.graphics().setDepth(5);
        this.trailGfx = this.add.graphics().setDepth(4);
        this.trailPoints = [];

        this.flares = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            speed: { min: 30, max: 130 },
            scale: { start: 0.36, end: 0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        //  Physics orb that preserves momentum across linked portals
        this.orb = this.physics.add.image(85, 385, 'orb').setScale(1.05).setDepth(10);
        this.orb.setBounce(0.65).setCollideWorldBounds(true);
        this.physics.add.collider(this.orb, this.platforms);

        //  Header, Portal Placement Toggle & Footer
        this.add.text(400, 26, 'Portals', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0b1020',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.modeBtn = this.add.text(766, 26, 'Click Places: BLUE', {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#0b1020',
            backgroundColor: '#22d3ee',
            padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });

        this.modeBtn.on('pointerdown', (ptr, lx, ly, ev) =>
        {
            ev.stopPropagation();
            this.placing = this.placing === 'A' ? 'B' : 'A';
            this.modeBtn.setText(this.placing === 'A' ? 'Click Places: BLUE' : 'Click Places: ORANGE')
                .setBackgroundColor(this.placing === 'A' ? '#22d3ee' : '#f97316');
        });

        this.hudText = this.add.text(400, 62, 'MOMENTUM LINKED: BLUE ⇄ ORANGE', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#fde047',
            backgroundColor: '#0b1020dd',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click inside chamber to move active portal  |  Toggle Blue/Orange top-right  |  Space to relaunch orb', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.input.on('pointerdown', (ptr) =>
        {
            if (ptr.y < 85 || ptr.y > 480 || ptr.x < 60 || ptr.x > 740) return;
            const target = this.placing === 'A' ? this.portalA : this.portalB;
            target.x = ptr.x;
            target.y = ptr.y;
            this.flares.explode(12, target.x, target.y);
            this.launchOrb();
        });

        this.input.keyboard.on('keydown-SPACE', () => this.launchOrb());

        //  Launch immediately so the orb enters Blue Portal and exits Orange Portal mid-arc around ~700ms!
        this.launchOrb();
        this.time.addEvent({ delay: 2600, loop: true, callback: () => this.launchOrb() });
    }

    launchOrb ()
    {
        this.trailPoints = [];
        this.cooldown = 0;
        this.orb.setPosition(80, 385);
        this.orb.setVelocity(345, -25);
        this.trailPoints.push({ x: 80, y: 385, break: false });
    }

    teleport (fromP, toP)
    {
        const vx = this.orb.body.velocity.x;
        const vy = this.orb.body.velocity.y;
        const speed = Math.max(260, Math.hypot(vx, vy));

        this.flares.explode(14, fromP.x, fromP.y);
        this.flares.explode(16, toP.x, toP.y);

        //  Emerge out of destination portal preserving speed along exit trajectory
        this.orb.setPosition(toP.x + 22, toP.y);
        this.orb.setVelocity(speed * 0.78, -speed * 0.32);
        this.trailPoints.push({ x: toP.x, y: toP.y, break: true });
        this.cooldown = 360;
    }

    update (time, delta)
    {
        if (this.cooldown > 0) this.cooldown -= delta;

        //  Record glowing trajectory breadcrumbs
        const last = this.trailPoints[this.trailPoints.length - 1];
        if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.orb.x, this.orb.y) > 10)
        {
            this.trailPoints.push({ x: this.orb.x, y: this.orb.y, break: false });
            if (this.trailPoints.length > 85) this.trailPoints.shift();
        }

        //  Check portal entry
        if (this.cooldown <= 0)
        {
            if (Phaser.Math.Distance.Between(this.orb.x, this.orb.y, this.portalA.x, this.portalA.y) < 34)
            {
                this.teleport(this.portalA, this.portalB);
            }
            else if (Phaser.Math.Distance.Between(this.orb.x, this.orb.y, this.portalB.x, this.portalB.y) < 34)
            {
                this.teleport(this.portalB, this.portalA);
            }
        }

        if (Phaser.Math.Distance.Between(this.orb.x, this.orb.y, this.targetStar.x, this.targetStar.y) < 36)
        {
            this.flares.emitParticleAt(this.targetStar.x, this.targetStar.y, 2);
        }

        //  Draw animated linked portals + momentum trail
        const pg = this.portalGfx;
        pg.clear();
        const pulse = 1 + Math.sin(time * 0.008) * 0.07;

        //  Subtle dashed quantum link between portals
        pg.lineStyle(1.5, 0x94a3b8, 0.35);
        for (let i = 0; i < 16; i += 2)
        {
            const t1 = i / 16;
            const t2 = (i + 1) / 16;
            pg.lineBetween(
                Phaser.Math.Linear(this.portalA.x, this.portalB.x, t1),
                Phaser.Math.Linear(this.portalA.y, this.portalB.y, t1),
                Phaser.Math.Linear(this.portalA.x, this.portalB.x, t2),
                Phaser.Math.Linear(this.portalA.y, this.portalB.y, t2)
            );
        }

        for (const p of [ this.portalA, this.portalB ])
        {
            pg.fillStyle(p.color, 0.22);
            pg.fillEllipse(p.x, p.y, 44 * pulse, 78 * pulse);
            pg.lineStyle(5, p.color, 1);
            pg.strokeEllipse(p.x, p.y, 38 * pulse, 72 * pulse);
            pg.lineStyle(2, 0xffffff, 0.85);
            pg.strokeEllipse(p.x, p.y, 26 * pulse, 56 * pulse);
        }

        const tg = this.trailGfx;
        tg.clear();
        for (let i = 1; i < this.trailPoints.length; i++)
        {
            const a = this.trailPoints[i - 1];
            const b = this.trailPoints[i];
            if (b.break) continue;
            tg.lineStyle(3, b.x > this.portalA.x + 30 ? 0xf97316 : 0x22d3ee, 0.82);
            tg.lineBetween(a.x, a.y, b.x, b.y);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1424',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 460 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
