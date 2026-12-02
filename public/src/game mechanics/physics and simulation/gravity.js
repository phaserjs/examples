class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('orb-blue', 'assets/sprites/orb-blue.png');
        this.load.image('orb-green', 'assets/sprites/orb-green.png');
        this.load.image('orb-red', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Floor & ceiling bounds
        this.floor = this.physics.add.staticImage(400, 524, 'platform').setDisplaySize(760, 26).refreshBody();
        this.ceiling = this.physics.add.staticImage(400, 114, 'platform').setDisplaySize(760, 16).setTint(0x4b5d8a).refreshBody();

        //  Three gravity lanes: Moon, Earth, Jupiter
        this.lanes = [
            { name: 'MOON', sub: '0.25g', gravity: 170, x: 195, key: 'orb-blue', color: 0x38bdf8, flare: 'blue' },
            { name: 'EARTH', sub: '1.0g', gravity: 640, x: 380, key: 'orb-green', color: 0x4ade80, flare: 'green' },
            { name: 'JUPITER', sub: '2.4g', gravity: 1500, x: 565, key: 'orb-red', color: 0xf87171, flare: 'red' }
        ];

        this.gravitySign = 1;
        this.manual = false;
        this.autoTimer = 0;

        //  Height ruler & lane guides
        const bgGfx = this.add.graphics();
        bgGfx.lineStyle(1, 0x94a3b8, 0.22);

        for (let y = 160; y <= 480; y += 80)
        {
            bgGfx.lineBetween(72, y, 665, y);
            this.add.text(64, y, `${480 - y}m`, {
                fontFamily: 'monospace',
                fontSize: '11px',
                color: '#94a3b8'
            }).setOrigin(1, 0.5);
        }

        for (const lane of this.lanes)
        {
            bgGfx.lineStyle(2, lane.color, 0.22);
            bgGfx.lineBetween(lane.x, 126, lane.x, 510);

            this.add.text(lane.x, 82, `${lane.name} (${lane.sub})`, {
                fontFamily: 'Arial',
                fontSize: '14px',
                fontStyle: 'bold',
                color: Phaser.Display.Color.IntegerToColor(lane.color).rgba,
                stroke: '#0b1020',
                strokeThickness: 4
            }).setOrigin(0.5);

            lane.velText = this.add.text(lane.x, 100, 'vy: 0', {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#e2e8f0'
            }).setOrigin(0.5);
        }

        this.trailGfx = this.add.graphics();
        this.arrowGfx = this.add.graphics();

        this.sparks = this.add.particles(0, 0, 'flares', {
            speed: { min: 40, max: 150 },
            scale: { start: 0.28, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        });

        this.orbs = [];
        this.extraOrbs = this.physics.add.group();
        this.physics.add.collider(this.extraOrbs, this.floor);
        this.physics.add.collider(this.extraOrbs, this.ceiling);

        //  Create one demo orb per gravity lane
        for (const lane of this.lanes)
        {
            const orb = this.physics.add.image(lane.x, 148, lane.key).setScale(1.65);
            orb.setCircle(11);
            orb.setBounce(0.58);
            orb.setCollideWorldBounds(true);
            orb.lane = lane;
            orb.trail = [];
            orb.trailTimer = 0;

            this.physics.add.collider(orb, this.floor, () => this.onImpact(orb));
            this.physics.add.collider(orb, this.ceiling, () => this.onImpact(orb));
            this.orbs.push(orb);
        }

        //  Header & gravity vector indicator
        this.add.text(400, 28, 'Gravity', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a0d1a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.gLabel = this.add.text(722, 392, '↓ g', {
            fontFamily: 'Arial',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#fde047',
            stroke: '#0a0d1a',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Interactive buttons
        this.makeButton(722, 165, 'Drop All', 0x2563eb, () =>
        {
            this.manual = true;
            this.dropAll();
        });

        this.flipBtnText = this.makeButton(722, 212, 'Flip ↓/↑', 0x7c3aed, () =>
        {
            this.manual = true;
            this.flipGravity();
        });

        this.add.text(400, 566, 'SPACE: Drop all  •  G: Flip gravity  •  Click any lane to drop an extra orb', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#0a0d1a',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manual = true;
            this.dropAll();
        });

        this.input.keyboard.on('keydown-G', () =>
        {
            this.manual = true;
            this.flipGravity();
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (pointer.x > 660 || pointer.y < 120 || pointer.y > 510)
            {
                return;
            }

            this.manual = true;

            //  Pick nearest lane gravity
            let nearest = this.lanes[0];
            for (const lane of this.lanes)
            {
                if (Math.abs(pointer.x - lane.x) < Math.abs(pointer.x - nearest.x))
                {
                    nearest = lane;
                }
            }

            const extra = this.extraOrbs.create(pointer.x, pointer.y, nearest.key).setScale(1.2);
            extra.setCircle(11);
            extra.setBounce(0.62);
            extra.setGravityY(nearest.gravity * this.gravitySign);
            extra.setVelocityX(Phaser.Math.Between(-35, 35));
            extra.baseGravity = nearest.gravity;

            if (this.extraOrbs.getLength() > 18)
            {
                const oldest = this.extraOrbs.getFirstAlive();
                if (oldest)
                {
                    oldest.destroy();
                }
            }
        });

        this.drawGravityArrow();
        this.dropAll(0.42);
    }

    makeButton (x, y, label, fill, onClick)
    {
        const bg = this.add.rectangle(x, y, 108, 34, fill, 0.92)
            .setStrokeStyle(2, 0xffffff, 0.65)
            .setInteractive({ useHandCursor: true });

        const txt = this.add.text(x, y, label, {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        bg.on('pointerdown', (p, lx, ly, event) =>
        {
            event.stopPropagation();
            onClick();
        });

        return txt;
    }

    onImpact (orb)
    {
        if (Math.abs(orb.body.velocity.y) > 90)
        {
            this.sparks.updateConfig({ frame: orb.lane.flare });
            this.sparks.explode(8, orb.x, orb.y + 14 * this.gravitySign);
        }
    }

    dropAll (preElapsed = 0)
    {
        const startY = this.gravitySign > 0 ? 148 : 488;
        for (const orb of this.orbs)
        {
            const g = orb.lane.gravity * this.gravitySign;
            orb.setGravityY(g);

            if (preElapsed > 0)
            {
                //  Pre-seed initial drop state & strobe trail so quadratic acceleration is visible immediately
                const y = Phaser.Math.Clamp(startY + 0.5 * g * preElapsed * preElapsed, 148, 492);
                const vy = g * preElapsed;
                orb.setPosition(orb.lane.x, y);
                orb.setVelocity(0, vy);
                orb.trail = [];
                for (let t = 0; t <= preElapsed; t += 0.065)
                {
                    const ty = Phaser.Math.Clamp(startY + 0.5 * g * t * t, 148, 492);
                    orb.trail.push({ x: orb.lane.x, y: ty });
                }
            }
            else
            {
                orb.setPosition(orb.lane.x, startY);
                orb.setVelocity(0, 0);
                orb.trail = [ { x: orb.x, y: orb.y } ];
            }
            orb.trailTimer = 0;
        }
    }

    flipGravity ()
    {
        this.gravitySign *= -1;
        this.gLabel.setText(this.gravitySign > 0 ? '↓ g' : '↑ -g');
        this.drawGravityArrow();

        for (const orb of this.orbs)
        {
            orb.setGravityY(orb.lane.gravity * this.gravitySign);
            orb.trail = [];
        }

        for (const extra of this.extraOrbs.children)
        {
            extra.setGravityY(extra.baseGravity * this.gravitySign);
        }
    }

    drawGravityArrow ()
    {
        this.arrowGfx.clear();
        const x = 722;
        const yTop = 265;
        const yBot = 365;

        this.arrowGfx.lineStyle(4, 0xfde047, 0.9);
        this.arrowGfx.lineBetween(x, yTop, x, yBot);

        if (this.gravitySign > 0)
        {
            this.arrowGfx.fillStyle(0xfde047, 1);
            this.arrowGfx.fillTriangle(x - 10, yBot - 6, x + 10, yBot - 6, x, yBot + 10);
        }
        else
        {
            this.arrowGfx.fillStyle(0xfde047, 1);
            this.arrowGfx.fillTriangle(x - 10, yTop + 6, x + 10, yTop + 6, x, yTop - 10);
        }
    }

    update (time, delta)
    {
        if (!this.manual)
        {
            this.autoTimer += delta;
            if (this.autoTimer >= 2800)
            {
                this.autoTimer = 0;
                this.dropAll();
            }
        }

        this.trailGfx.clear();

        //  Strobe trail dots at fixed time intervals show quadratic acceleration
        for (const orb of this.orbs)
        {
            orb.trailTimer += delta;
            if (orb.trailTimer >= 65 && Math.abs(orb.body.velocity.y) > 20)
            {
                orb.trailTimer = 0;
                orb.trail.push({ x: orb.x, y: orb.y });
                if (orb.trail.length > 14)
                {
                    orb.trail.shift();
                }
            }

            const n = orb.trail.length;
            for (let i = 0; i < n; i++)
            {
                const pt = orb.trail[i];
                const alpha = ((i + 1) / n) * 0.65;
                this.trailGfx.fillStyle(orb.lane.color, alpha);
                this.trailGfx.fillCircle(pt.x, pt.y, 3 + (i / n) * 4);
            }

            orb.lane.velText.setText(`vy: ${Math.round(orb.body.velocity.y)}`);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1324',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
