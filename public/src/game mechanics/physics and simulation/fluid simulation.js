class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('drop', 'assets/sprites/aqua_ball.png');
        this.load.image('platform', 'assets/sprites/platform.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.matter.world.setBounds(12, 60, 776, 480);

        const wallOpts = { isStatic: true, friction: 0.02, restitution: 0.08 };

        //  Upper water chute guiding flow from spout toward central diverter
        this.addWall(220, 178, 250, 16, 0.24, 0x94a3b8);

        //  Water pipe spout graphic on top-left
        const pipeGfx = this.add.graphics();
        pipeGfx.fillStyle(0x64748b, 1);
        pipeGfx.fillRoundedRect(46, 94, 78, 34, 6);
        pipeGfx.lineStyle(2, 0xcbd5e1, 0.85);
        pipeGfx.strokeRoundedRect(46, 94, 78, 34, 6);
        pipeGfx.fillStyle(0xcbd5e1, 1);
        pipeGfx.fillRect(114, 90, 12, 42);

        //  Left & Right catch basins at bottom with high-contrast walls
        this.addWall(102, 456, 16, 134, 0, 0x64748b);
        this.addWall(344, 456, 16, 134, 0, 0x64748b);
        this.addWall(223, 520, 258, 18, 0, 0x64748b);

        this.addWall(456, 456, 16, 134, 0, 0x64748b);
        this.addWall(698, 456, 16, 134, 0, 0x64748b);
        this.addWall(577, 520, 258, 18, 0, 0x64748b);

        //  Steerable central diverter gate rendered brightly in gold
        this.gateDir = 1;
        this.gateAngle = 0.44;
        this.gateBody = this.matter.add.rectangle(400, 286, 168, 16, { ...wallOpts, angle: this.gateAngle });
        this.gateSprite = this.add.rectangle(400, 286, 168, 16, 0xf59e0b, 1)
            .setStrokeStyle(2, 0xfef08a, 0.95)
            .setRotation(this.gateAngle);

        this.add.circle(400, 286, 9, 0xffffff).setStrokeStyle(3, 0x0f172a);

        //  Fluid particle pool (real Matter.js low-friction circles)
        this.droplets = [];
        this.maxDroplets = 105;
        this.spawnTimer = 0;

        //  Custom player-drawn guide ramps
        this.customWalls = [];
        this.drawing = false;
        this.lastDrawPt = null;

        //  Pre-seed active water flow along chute, waterfall & right basin for immediate lively state
        for (let i = 0; i < 24; i++)
        {
            this.spawnDroplet(135 + i * 10, 128 + i * 2.2, 2.2, 0.5);
        }
        for (let i = 0; i < 16; i++)
        {
            this.spawnDroplet(385 + i * 7, 255 + i * 7, 2.4, 2.5);
        }
        for (let i = 0; i < 28; i++)
        {
            this.spawnDroplet(505 + (i % 9) * 16, 495 - Math.floor(i / 9) * 16, 0, 0);
        }

        //  Header, basin counters & interactive controls
        this.add.text(400, 28, 'Fluid Simulation', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a0d14',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.leftCountText = this.add.text(223, 540, 'LEFT BASIN: 0', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setOrigin(0.5);

        this.rightCountText = this.add.text(577, 540, 'RIGHT BASIN: 0', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setOrigin(0.5);

        this.makeButton(612, 92, 'Flip Gate (SPACE)', 0xd97706, () => this.flipGate());
        this.makeButton(732, 92, 'Clear Ramps', 0x475569, () => this.clearCustomWalls());

        this.add.text(400, 572, 'SPACE / LEFT / RIGHT: Tilt diverter gate  •  Click & Drag anywhere to draw custom guide ramps!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#0a0d14',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Draw solid ramp segments by dragging the mouse
        this.input.on('pointerdown', (pointer) =>
        {
            if (pointer.y < 120 && pointer.x > 520)
            {
                return;
            }
            this.drawing = true;
            this.lastDrawPt = { x: pointer.x, y: pointer.y };
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (!this.drawing || !this.lastDrawPt)
            {
                return;
            }
            const dist = Phaser.Math.Distance.Between(this.lastDrawPt.x, this.lastDrawPt.y, pointer.x, pointer.y);
            if (dist >= 22 && this.customWalls.length < 48)
            {
                const mx = (this.lastDrawPt.x + pointer.x) * 0.5;
                const my = (this.lastDrawPt.y + pointer.y) * 0.5;
                const angle = Math.atan2(pointer.y - this.lastDrawPt.y, pointer.x - this.lastDrawPt.x);
                const body = this.matter.add.rectangle(mx, my, dist + 4, 10, { isStatic: true, friction: 0.02, angle });
                const vis = this.add.rectangle(mx, my, dist + 4, 10, 0x38bdf8, 0.92).setRotation(angle);
                this.customWalls.push({ body, vis });
                this.lastDrawPt = { x: pointer.x, y: pointer.y };
            }
        });

        this.input.on('pointerup', () =>
        {
            this.drawing = false;
            this.lastDrawPt = null;
        });

        this.input.keyboard.on('keydown-SPACE', () => this.flipGate());
        this.input.keyboard.on('keydown-LEFT', () =>
        {
            this.gateDir = -1;
        });
        this.input.keyboard.on('keydown-RIGHT', () =>
        {
            this.gateDir = 1;
        });
    }

    addWall (x, y, w, h, angle, color)
    {
        this.matter.add.rectangle(x, y, w, h, { isStatic: true, friction: 0.02, restitution: 0.08, angle });
        this.add.rectangle(x, y, w, h, color, 0.95)
            .setStrokeStyle(2, 0xcbd5e1, 0.8)
            .setRotation(angle);
    }

    makeButton (x, y, label, fill, onClick)
    {
        const bg = this.add.rectangle(x, y, label.length > 12 ? 132 : 96, 32, fill, 0.92)
            .setStrokeStyle(2, 0xffffff, 0.7)
            .setInteractive({ useHandCursor: true });

        this.add.text(x, y, label, {
            fontFamily: 'Arial',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        bg.on('pointerdown', (p, lx, ly, event) =>
        {
            event.stopPropagation();
            onClick();
        });
    }

    flipGate ()
    {
        this.gateDir *= -1;
    }

    clearCustomWalls ()
    {
        for (const w of this.customWalls)
        {
            this.matter.world.remove(w.body);
            w.vis.destroy();
        }
        this.customWalls = [];
    }

    spawnDroplet (x, y, vx, vy)
    {
        if (this.droplets.length >= this.maxDroplets)
        {
            //  Recycle oldest droplet back to the pipe spout for continuous flow
            const recycled = this.droplets.shift();
            recycled.setPosition(x, y).setVelocity(vx, vy);
            this.droplets.push(recycled);
            return;
        }

        const drop = this.matter.add.image(x, y, 'drop');
        drop.setDisplaySize(16, 16);
        drop.setCircle(7.5, {
            friction: 0.004,
            frictionAir: 0.002,
            restitution: 0.12,
            density: 0.003
        });
        drop.setVelocity(vx, vy);
        this.droplets.push(drop);
    }

    update (time, delta)
    {
        //  Smoothly tilt central diverter gate
        const targetAngle = this.gateDir * 0.44;
        this.gateAngle = Phaser.Math.Linear(this.gateAngle, targetAngle, 0.14);
        Phaser.Physics.Matter.Matter.Body.setAngle(this.gateBody, this.gateAngle);
        this.gateSprite.setRotation(this.gateAngle);

        //  Continuous stream pouring out of pipe spout
        this.spawnTimer += delta;
        if (this.spawnTimer >= 72)
        {
            this.spawnTimer = 0;
            this.spawnDroplet(
                132 + Phaser.Math.FloatBetween(-4, 4),
                112 + Phaser.Math.FloatBetween(-4, 4),
                Phaser.Math.FloatBetween(2.2, 3.4),
                Phaser.Math.FloatBetween(-0.2, 0.6)
            );
        }

        //  Count pooled water particles in each catch basin
        let leftCount = 0;
        let rightCount = 0;
        for (const d of this.droplets)
        {
            if (d.y > 395 && d.y < 525)
            {
                if (d.x > 116 && d.x < 330)
                {
                    leftCount++;
                }
                else if (d.x > 470 && d.x < 684)
                {
                    rightCount++;
                }
            }
        }

        this.leftCountText.setText(`LEFT BASIN: ${leftCount}`);
        this.rightCountText.setText(`RIGHT BASIN: ${rightCount}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#12151e',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 0.85 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
