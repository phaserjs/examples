class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('drone', 'assets/sprites/shinyball.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.trailGfx = this.add.graphics();
        this.ship = this.add.sprite(240, 290, 'ship').setScale(1.8).setDepth(5);
        this.bullets = this.physics.add.group();
        this.enemies = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue' ],
            speed: { min: 60, max: 180 },
            scale: { start: 0.35, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        });

        this.history = [];
        this.drones = [];
        this.droneCount = 3;
        this.spacing = 16;
        this.manualControl = false;
        this.lastFired = 0;

        //  Pre-fill breadcrumb history along a graceful S-curve so drones trail visibly from frame 1
        for (let i = 0; i < 80; i++)
        {
            const tt = -i * 0.04;
            this.history.push({
                x: 220 + Math.sin(tt * 1.4) * 95,
                y: 295 + Math.sin(tt * 2.2) * 115
            });
        }
        this.ship.setPosition(this.history[0].x, this.history[0].y);

        this.rebuildDrones();

        for (let i = 0; i < 5; i++)
        {
            const e = this.enemies.create(650 + (i % 2) * 60, 125 + i * 82, 'baddie').setScale(1.3);
            e.setData('baseY', e.y);
            e.setData('phase', i * 1.1);
        }

        //  Pre-fire a synchronized salvo from ship + all 3 drones
        this.fireAll();

        this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) =>
        {
            this.sparks.explode(8, enemy.x, enemy.y);
            bullet.destroy();
            enemy.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(70, () =>
            {
                if (enemy.active) enemy.clearTint();
            });
        });

        //  HUD
        this.add.text(400, 26, 'Options / Drones', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.countText = this.add.text(24, 24, 'OPTIONS: 3', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        });

        const addBtn = this.add.text(776, 24, '+ ADD OPTION', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#0f172a', backgroundColor: '#facc15', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setInteractive({ useHandCursor: true });

        addBtn.on('pointerdown', (p, lx, ly, event) =>
        {
            event.stopPropagation();
            this.droneCount = (this.droneCount % 4) + 1;
            this.rebuildDrones();
            this.countText.setText(`OPTIONS: ${this.droneCount}`);
        });

        this.add.text(400, 568, 'Move Mouse or Arrow Keys — trailing Options follow your path history and copy fire', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.x > 0 && pointer.y > 0)
            {
                this.manualControl = true;
            }
        });
    }

    rebuildDrones ()
    {
        this.drones.forEach((d) => d.destroy());
        this.drones = [];

        for (let i = 0; i < this.droneCount; i++)
        {
            const pt = this.history[(i + 1) * this.spacing] || this.history[0];
            const d = this.add.sprite(pt.x, pt.y, 'drone').setScale(0.85).setTint(0xfacc15).setDepth(4);
            this.drones.push(d);
        }
    }

    fireAll ()
    {
        const mainShot = this.bullets.create(this.ship.x + 38, this.ship.y, 'bullet');
        mainShot.setScale(1.7).setRotation(Math.PI / 2).setTint(0x38bdf8).setVelocity(580, 0);

        this.drones.forEach((d) =>
        {
            const optShot = this.bullets.create(d.x + 18, d.y, 'bullet');
            optShot.setScale(1.45).setRotation(Math.PI / 2).setTint(0xfacc15).setVelocity(580, 0);
        });
    }

    update (time)
    {
        if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown)
        {
            this.manualControl = true;
        }

        const prevX = this.ship.x;
        const prevY = this.ship.y;

        if (this.manualControl)
        {
            let movedKey = false;
            if (this.cursors.left.isDown) { this.ship.x -= 5; movedKey = true; }
            if (this.cursors.right.isDown) { this.ship.x += 5; movedKey = true; }
            if (this.cursors.up.isDown) { this.ship.y -= 5; movedKey = true; }
            if (this.cursors.down.isDown) { this.ship.y += 5; movedKey = true; }

            if (!movedKey)
            {
                this.ship.x = Phaser.Math.Linear(this.ship.x, Phaser.Math.Clamp(this.input.activePointer.x, 70, 480), 0.14);
                this.ship.y = Phaser.Math.Linear(this.ship.y, Phaser.Math.Clamp(this.input.activePointer.y, 90, 500), 0.14);
            }
        }
        else
        {
            const tt = time * 0.001;
            this.ship.x = 220 + Math.sin(tt * 1.4) * 95;
            this.ship.y = 295 + Math.sin(tt * 2.2) * 115;
        }

        this.ship.x = Phaser.Math.Clamp(this.ship.x, 70, 480);
        this.ship.y = Phaser.Math.Clamp(this.ship.y, 90, 500);

        //  Only record a new breadcrumb when the ship actually moves (classic Gradius behavior!)
        if (Phaser.Math.Distance.Between(prevX, prevY, this.ship.x, this.ship.y) > 1.5)
        {
            this.history.unshift({ x: this.ship.x, y: this.ship.y });
            if (this.history.length > 100) this.history.pop();
        }

        //  Position each Option drone along the recorded path history
        this.trailGfx.clear();
        this.trailGfx.lineStyle(3, 0xfacc15, 0.58);

        const maxIdx = Math.min(this.history.length - 1, this.droneCount * this.spacing);
        for (let i = 0; i < maxIdx; i += 2)
        {
            const a = this.history[i];
            const b = this.history[i + 1];
            this.trailGfx.lineBetween(a.x, a.y, b.x, b.y);
        }

        for (let i = 0; i < this.drones.length; i++)
        {
            const idx = Math.min(this.history.length - 1, (i + 1) * this.spacing);
            const pt = this.history[idx];
            this.drones[i].setPosition(pt.x, pt.y);
            this.drones[i].rotation = time * 0.004;
        }

        if (time - this.lastFired > 270)
        {
            this.lastFired = time;
            this.fireAll();
        }

        this.enemies.children.forEach((e) =>
        {
            e.y = e.getData('baseY') + Math.sin(time * 0.002 + e.getData('phase')) * 32;
        });

        this.bullets.children.forEach((b) =>
        {
            if (b.x > 820) b.destroy();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
