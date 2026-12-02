class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('stars', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.stars = this.add.tileSprite(400, 300, 800, 600, 'stars');

        //  Scrolling canyon ceiling & floor graphics
        this.terrainGfx = this.add.graphics();
        this.scrollX = 0;

        this.add.rectangle(400, 50, 800, 100, 0x090d1a, 0.9);
        this.add.rectangle(400, 566, 800, 68, 0x090d1a, 0.92);
        this.hudGfx = this.add.graphics();

        this.add.text(400, 22, 'Fuel', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(56, 66, 'FUEL', {
            font: 'bold 16px Arial',
            fill: '#fde047'
        }).setOrigin(0, 0.5);

        this.fuelPctText = this.add.text(392, 66, '58%', {
            font: 'bold 16px Arial',
            fill: '#4ade80'
        }).setOrigin(0, 0.5);

        this.distText = this.add.text(745, 66, 'DIST: 120 m', {
            font: 'bold 16px Arial',
            fill: '#38bdf8'
        }).setOrigin(1, 0.5);

        this.warnText = this.add.text(400, 148, '', {
            font: 'bold 22px Arial',
            fill: '#ef4444',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Ship + thruster particles
        this.ship = this.add.image(165, 315, 'ship').setScale(1.85);
        this.thruster = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            lifespan: 260,
            speedX: { min: -240, max: -120 },
            speedY: { min: -25, max: 25 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            frequency: 30
        });
        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.fuel = 58;
        this.distance = 120;
        this.outOfFuel = false;
        this.autoDemo = true;
        this.pods = [];
        this.spawnTimer = 1100;

        //  Pre-seed fuel pods so screenshot immediately shows draining meter + approaching fuel pickup
        this.spawnPod(370, 295);
        this.spawnPod(660, 365);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyW = this.input.keyboard.addKey('W');
        this.keyS = this.input.keyboard.addKey('S');
        this.keySpace = this.input.keyboard.addKey('SPACE');

        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
            if (this.outOfFuel)
            {
                this.resetRun();
            }
        });
        this.input.on('pointerdown', () =>
        {
            this.autoDemo = false;
            if (this.outOfFuel)
            {
                this.resetRun();
            }
        });

        this.add.text(400, 568, 'UP / DOWN (or W / S / Mouse) to collect red FUEL pods  |  Hold SPACE for Afterburner (2x burn!)', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    spawnPod (x, y)
    {
        const container = this.add.container(x, y);
        const glow = this.add.circle(0, 0, 26, 0xef4444, 0.25);
        const body = this.add.rectangle(0, 0, 34, 40, 0xdc2626).setStrokeStyle(3, 0xfef08a);
        const cap = this.add.rectangle(0, -23, 16, 7, 0x94a3b8);
        const label = this.add.text(0, 1, 'F', {
            font: 'bold 22px Arial',
            fill: '#fef08a'
        }).setOrigin(0.5);
        container.add([ glow, body, cap, label ]);
        container.baseY = y;
        container.phase = Phaser.Math.FloatBetween(0, 6);
        this.pods.push(container);
    }

    resetRun ()
    {
        this.fuel = 85;
        this.distance = 0;
        this.outOfFuel = false;
        this.ship.setPosition(165, 315).setAngle(0);
        this.thruster.start();
        this.warnText.setText('');
        this.pods.forEach((p) => p.destroy());
        this.pods = [];
        this.spawnPod(520, 270);
        this.spawnPod(780, 365);
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 18px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 42, alpha: 0, duration: 750, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (!this.outOfFuel)
        {
            const boosting = !this.autoDemo && this.keySpace.isDown;
            const speed = boosting ? 320 : 185;
            const burnRate = boosting ? 24 : 11;

            this.stars.tilePositionX += speed * 0.45 * dt;
            this.scrollX += speed * dt;
            this.distance += speed * 0.12 * dt;
            this.fuel = Math.max(0, this.fuel - burnRate * dt);

            if (this.autoDemo)
            {
                const nextPod = this.pods.find((p) => p.x > this.ship.x - 20);
                const targetY = nextPod ? nextPod.y : 315;
                this.ship.y += Phaser.Math.Clamp((targetY - this.ship.y) * 3.5, -200, 200) * dt;
            }
            else
            {
                let vy = 0;
                if (this.cursors.up.isDown || this.keyW.isDown)
                {
                    vy = -250;
                }
                else if (this.cursors.down.isDown || this.keyS.isDown)
                {
                    vy = 250;
                }
                else if (this.input.activePointer.isDown)
                {
                    vy = Phaser.Math.Clamp((this.input.activePointer.y - this.ship.y) * 5, -260, 260);
                }
                this.ship.y += vy * dt;
            }

            this.ship.y = Phaser.Math.Clamp(this.ship.y, 175, 435);
            this.thruster.setPosition(this.ship.x - 42, this.ship.y);

            this.spawnTimer -= delta;
            if (this.spawnTimer <= 0)
            {
                this.spawnTimer = 1750;
                this.spawnPod(835, Phaser.Math.Between(200, 410));
            }

            for (let i = this.pods.length - 1; i >= 0; i--)
            {
                const pod = this.pods[i];
                pod.x -= speed * dt;
                pod.y = pod.baseY + Math.sin(time * 0.005 + pod.phase) * 10;

                if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, pod.x, pod.y) < 46)
                {
                    this.fuel = Math.min(100, this.fuel + 36);
                    this.burst.explode(18, pod.x, pod.y);
                    this.floatMsg(pod.x, pod.y - 26, '+36% FUEL!', '#4ade80');
                    pod.destroy();
                    this.pods.splice(i, 1);
                }
                else if (pod.x < -40)
                {
                    pod.destroy();
                    this.pods.splice(i, 1);
                }
            }

            if (this.fuel <= 0)
            {
                this.outOfFuel = true;
                this.thruster.stop();
                this.warnText.setText('OUT OF FUEL — ENGINE STALLED!').setAlpha(1);
                this.time.delayedCall(1700, () =>
                {
                    if (this.outOfFuel)
                    {
                        this.resetRun();
                    }
                });
            }
            else if (this.fuel < 30)
            {
                this.warnText.setText('LOW FUEL!').setAlpha(0.5 + 0.5 * Math.sin(time * 0.015));
            }
            else
            {
                this.warnText.setText('');
            }
        }
        else
        {
            this.ship.y = Math.min(460, this.ship.y + 130 * dt);
            this.ship.angle = Math.min(35, this.ship.angle + 45 * dt);
        }

        //  Draw scrolling cavern ceiling and floor
        this.terrainGfx.clear();
        this.terrainGfx.fillStyle(0x334155, 1);
        this.terrainGfx.lineStyle(3, 0x64748b, 1);

        //  Upper canyon ridge
        this.terrainGfx.beginPath();
        this.terrainGfx.moveTo(0, 100);
        for (let x = 0; x <= 840; x += 40)
        {
            const h = 122 + Math.sin((x + this.scrollX) * 0.016) * 16 + Math.cos((x + this.scrollX) * 0.04) * 8;
            this.terrainGfx.lineTo(x, h);
        }
        this.terrainGfx.lineTo(840, 100);
        this.terrainGfx.closePath();
        this.terrainGfx.fillPath();
        this.terrainGfx.strokePath();

        //  Lower canyon ridge
        this.terrainGfx.beginPath();
        this.terrainGfx.moveTo(0, 532);
        for (let x = 0; x <= 840; x += 40)
        {
            const h = 492 + Math.cos((x + this.scrollX) * 0.018) * 18 + Math.sin((x + this.scrollX) * 0.045) * 8;
            this.terrainGfx.lineTo(x, h);
        }
        this.terrainGfx.lineTo(840, 532);
        this.terrainGfx.closePath();
        this.terrainGfx.fillPath();
        this.terrainGfx.strokePath();

        //  Draw Fuel bar
        this.hudGfx.clear();
        const bx = 112;
        const by = 55;
        const bw = 266;
        const bh = 22;
        const color = this.fuel < 30 ? 0xef4444 : (this.fuel < 55 ? 0xf59e0b : 0x22c55e);

        this.hudGfx.fillStyle(0x1e293b, 1);
        this.hudGfx.fillRoundedRect(bx, by, bw, bh, 6);
        this.hudGfx.lineStyle(2, 0x94a3b8, 1);
        this.hudGfx.strokeRoundedRect(bx, by, bw, bh, 6);
        this.hudGfx.fillStyle(color, 1);
        this.hudGfx.fillRoundedRect(bx + 3, by + 3, (bw - 6) * (this.fuel / 100), bh - 6, 4);

        this.fuelPctText.setText(`${Math.ceil(this.fuel)}%`).setColor(this.fuel < 30 ? '#f87171' : '#4ade80');
        this.distText.setText(`DIST: ${Math.floor(this.distance)} m`);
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
