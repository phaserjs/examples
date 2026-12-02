class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('car', 'assets/sprites/car-yellow.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('spikedball', 'assets/sprites/spikedball.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  3-lane top-down highway road
        this.laneY = [ 205, 315, 425 ];
        this.add.rectangle(400, 315, 800, 350, 0x1e2433);
        this.add.rectangle(400, 140, 800, 12, 0xef476f);
        this.add.rectangle(400, 490, 800, 12, 0xef476f);

        //  Scrolling dashed lane divider lines
        this.roadGfx = this.add.graphics();
        this.dashOffset = 0;

        //  Left-side interactive lane badges (LANE 1 / 2 / 3)
        this.laneBadges = [];
        for (let i = 0; i < 3; i++)
        {
            const y = this.laneY[i];
            const rect = this.add.rectangle(58, y, 82, 34, 0x0f172a, 0.9)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });
            const label = this.add.text(58, y, `LANE ${i + 1}`, {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#94a3b8'
            }).setOrigin(0.5);

            rect.on('pointerdown', () =>
            {
                this.manual = true;
                this.switchLane(i);
            });
            this.laneBadges.push({ rect, label });
        }

        //  Hit / collect sparks
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 50, max: 160 },
            scale: { start: 0.3, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        });

        //  Player car locked to fixed lanes
        this.currentLane = 1;
        this.car = this.add.sprite(195, this.laneY[this.currentLane], 'car').setScale(0.74);

        //  Pre-seeded oncoming lane obstacles & star coins so scene is immediately lively
        this.items = [];
        const seeds = [
            { lane: 1, x: 460, type: 'hazard', key: 'crate', scale: 0.95 },
            { lane: 0, x: 640, type: 'hazard', key: 'spikedball', scale: 0.65 },
            { lane: 2, x: 540, type: 'star', key: 'star', scale: 0.45 },
            { lane: 1, x: 820, type: 'hazard', key: 'spikedball', scale: 0.65 },
            { lane: 0, x: 960, type: 'star', key: 'star', scale: 0.45 },
            { lane: 2, x: 900, type: 'hazard', key: 'crate', scale: 0.95 }
        ];
        for (const s of seeds)
        {
            const spr = this.add.image(s.x, this.laneY[s.lane], s.key).setScale(s.scale);
            this.items.push({ lane: s.lane, type: s.type, spr });
        }

        //  Header & HUD
        this.add.text(400, 28, 'Lane Movement', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.hudText = this.add.text(400, 74, 'ACTIVE: LANE 2  |  DODGED: 0  |  STARS: 0', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffd166',
            backgroundColor: '#0f172acc',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5);

        this.add.text(400, 560, 'UP / DOWN (or W / S) or Click any lane to snap between the 3 fixed lanes', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0'
        }).setOrigin(0.5);

        //  Controls & state
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        this.sKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
        this.manual = false;
        this.dodged = 0;
        this.stars = 0;
        this.speed = 320;
        this.aiCooldown = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        //  Click anywhere on the road to snap directly to that lane
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 140 && p.y < 490)
            {
                this.manual = true;
                const nearest = p.y < 260 ? 0 : (p.y < 370 ? 1 : 2);
                this.switchLane(nearest);
            }
        });

        this.updateBadges();
    }

    switchLane (nextLane)
    {
        nextLane = Phaser.Math.Clamp(nextLane, 0, 2);
        if (nextLane === this.currentLane)
        {
            return;
        }

        const dir = nextLane > this.currentLane ? 1 : -1;
        this.currentLane = nextLane;
        this.updateBadges();

        this.tweens.killTweensOf(this.car);
        this.car.setAngle(dir * 12);
        this.tweens.add({
            targets: this.car,
            y: this.laneY[nextLane],
            angle: 0,
            duration: 135,
            ease: 'Cubic.easeOut'
        });
    }

    updateBadges ()
    {
        for (let i = 0; i < 3; i++)
        {
            const active = i === this.currentLane;
            this.laneBadges[i].rect.setStrokeStyle(2, active ? 0xffd166 : 0x475569);
            this.laneBadges[i].rect.setFillStyle(active ? 0x263554 : 0x0f172a, 0.95);
            this.laneBadges[i].label.setColor(active ? '#ffd166' : '#94a3b8');
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Animate dashed lane dividers
        this.dashOffset = (this.dashOffset + this.speed * dt) % 64;
        const g = this.roadGfx;
        g.clear();
        g.lineStyle(4, 0xf8fafc, 0.55);
        for (const divY of [ 260, 370 ])
        {
            for (let x = -64; x < 864; x += 64)
            {
                g.lineBetween(x - this.dashOffset, divY, x - this.dashOffset + 34, divY);
            }
        }

        //  Player input or smart lane-dodging auto-demo
        if (this.manual)
        {
            if (Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.wKey))
            {
                this.switchLane(this.currentLane - 1);
            }
            else if (Phaser.Input.Keyboard.JustDown(this.cursors.down) || Phaser.Input.Keyboard.JustDown(this.sKey))
            {
                this.switchLane(this.currentLane + 1);
            }
        }
        else
        {
            this.aiCooldown = Math.max(0, this.aiCooldown - delta);
            if (this.aiCooldown === 0)
            {
                //  Check if a hazard is approaching in the current lane
                const threat = this.items.find((it) =>
                    it.type === 'hazard' && it.lane === this.currentLane && it.spr.x > 195 && it.spr.x < 430
                );
                if (threat)
                {
                    //  Pick safest open lane
                    const candidates = [ 0, 1, 2 ].filter((l) => l !== this.currentLane);
                    const safe = candidates.find((l) => !this.items.some((it) =>
                        it.type === 'hazard' && it.lane === l && it.spr.x > 160 && it.spr.x < 440
                    ));
                    this.switchLane(safe !== undefined ? safe : candidates[0]);
                    this.aiCooldown = 260;
                }
            }
        }

        //  Scroll oncoming traffic & stars strictly inside their lanes
        for (const it of this.items)
        {
            it.spr.x -= this.speed * dt;
            if (it.spr.texture.key === 'spikedball')
            {
                it.spr.angle -= 180 * dt;
            }

            if (it.spr.visible && it.lane === this.currentLane && Math.abs(it.spr.x - this.car.x) < 58)
            {
                if (it.type === 'star')
                {
                    it.spr.setVisible(false);
                    this.stars++;
                    this.sparks.explode(12, it.spr.x, it.spr.y);
                }
                else
                {
                    it.spr.setVisible(false);
                    this.car.setTint(0xff5555).setTintMode(Phaser.TintModes.FILL);
                    this.time.delayedCall(200, () => this.car.clearTint());
                }
            }

            if (it.spr.x < -50)
            {
                if (it.type === 'hazard' && it.spr.visible)
                {
                    this.dodged++;
                }
                it.lane = Phaser.Math.Between(0, 2);
                it.spr.setPosition(850 + Phaser.Math.Between(0, 160), this.laneY[it.lane]).setVisible(true);
            }
        }

        this.hudText.setText(`ACTIVE: LANE ${this.currentLane + 1}  |  DODGED: ${this.dodged}  |  STARS: ${this.stars}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f172a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
