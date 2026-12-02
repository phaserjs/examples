class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('stars', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('mine', 'assets/sprites/mine.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.stars = this.add.tileSprite(400, 300, 800, 600, 'stars').setAlpha(0.55);

        //  Procedural scrolling ceiling & floor cavern columns
        this.scrollSpeed = 235;
        this.colWidth = 44;
        this.colCount = 21;
        this.scrollOffset = 0;
        this.colIndex = 0;
        this.columns = [];
        for (let i = 0; i < this.colCount; i++)
        {
            this.columns.push(this.makeColumnHeights(i));
        }
        this.terrainGfx = this.add.graphics();

        //  Scrolling hazards (mines) and pickups (stars) inside the corridor
        this.hazards = [];
        for (let i = 0; i < 4; i++)
        {
            const m = this.add.image(460 + i * 210, 240 + (i % 2) * 125, 'mine').setScale(1.15);
            this.hazards.push(m);
        }

        this.pickups = [];
        for (let i = 0; i < 3; i++)
        {
            const s = this.add.image(370 + i * 260, 310 + ((i % 2) ? -65 : 55), 'star').setScale(0.36);
            this.pickups.push(s);
        }

        //  Engine exhaust
        this.exhaust = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow' ],
            speed: { min: 80, max: 180 },
            angle: { min: 165, max: 195 },
            scale: { start: 0.3, end: 0 },
            lifespan: 300,
            blendMode: 'ADD',
            emitting: false
        });

        //  Player ship pushed relentlessly forward
        this.ship = this.add.sprite(220, 300, 'ship').setScale(1.55);

        //  Pulsing "»»»" forced-scroll indicator on the right edge
        this.chevrons = this.add.text(742, 300, '»»»', {
            fontFamily: 'Arial',
            fontSize: '36px',
            fontStyle: 'bold',
            color: '#44eeff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({
            targets: this.chevrons,
            x: 758,
            alpha: 0.4,
            duration: 500,
            yoyo: true,
            repeat: -1
        });

        //  Header & Telemetry HUD
        this.add.text(400, 28, 'Forced Scrolling', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.hudText = this.add.text(400, 66, 'SCROLL: 235 px/s  |  DIST: 0 m  |  STARS: 0', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffd166',
            backgroundColor: '#0b1426cc',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.add.text(400, 566, 'ARROW KEYS / WASD or move pointer to weave through the relentlessly scrolling corridor', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Controls & state
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.manual = false;
        this.pointerTarget = null;
        this.distance = 0;
        this.score = 0;
        this.hitCooldown = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
            this.pointerTarget = null;
        });

        this.input.on('pointermove', (p) =>
        {
            if (p.isDown || this.manual)
            {
                this.manual = true;
                this.pointerTarget = { x: p.x, y: p.y };
            }
        });

        this.input.on('pointerdown', (p) =>
        {
            this.manual = true;
            this.pointerTarget = { x: p.x, y: p.y };
        });
    }

    makeColumnHeights (idx)
    {
        const wave = Math.sin(idx * 0.48) * 58 + Math.cos(idx * 0.23) * 28;
        const center = 305 + wave;
        const gapHalf = 108;
        return {
            topH: Phaser.Math.Clamp(center - gapHalf, 88, 260),
            botY: Phaser.Math.Clamp(center + gapHalf, 345, 515)
        };
    }

    corridorCenterAt (x)
    {
        const i = Phaser.Math.Clamp(Math.floor((x + this.scrollOffset) / this.colWidth), 0, this.columns.length - 1);
        const c = this.columns[i];
        return (c.topH + c.botY) * 0.5;
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const dx = this.scrollSpeed * dt;

        //  Advance unstoppable forced scroll
        this.stars.tilePositionX += dx * 0.55;
        this.distance += dx * 0.25;
        this.scrollOffset += dx;

        while (this.scrollOffset >= this.colWidth)
        {
            this.scrollOffset -= this.colWidth;
            this.columns.shift();
            this.colIndex++;
            this.columns.push(this.makeColumnHeights(this.colIndex + this.colCount));
        }

        //  Draw jagged scrolling ceiling & floor corridor
        const g = this.terrainGfx;
        g.clear();
        for (let i = 0; i < this.columns.length; i++)
        {
            const c = this.columns[i];
            const x = i * this.colWidth - this.scrollOffset;
            g.fillStyle(0x1e293b, 0.95);
            g.fillRect(x, 0, this.colWidth + 1, c.topH);
            g.fillRect(x, c.botY, this.colWidth + 1, 600 - c.botY);

            g.fillStyle(0x38bdf8, 0.7);
            g.fillRect(x, c.topH - 5, this.colWidth + 1, 5);
            g.fillRect(x, c.botY, this.colWidth + 1, 5);
        }

        //  Move hazards & pickups along the forced scroll
        for (const m of this.hazards)
        {
            m.x -= dx;
            m.angle += 90 * dt;
            if (m.x < -30)
            {
                m.x = 840;
                const mid = this.corridorCenterAt(780);
                m.y = mid + Phaser.Math.Between(-58, 58);
            }
        }

        for (const s of this.pickups)
        {
            s.x -= dx;
            s.angle += 50 * dt;
            if (s.x < -30)
            {
                s.x = 840;
                s.y = this.corridorCenterAt(780) + Phaser.Math.Between(-45, 45);
                s.setVisible(true);
            }
            if (s.visible && Phaser.Math.Distance.Between(this.ship.x, this.ship.y, s.x, s.y) < 34)
            {
                s.setVisible(false);
                this.score++;
                this.exhaust.explode(10, s.x, s.y);
            }
        }

        //  Steer ship (or auto-demo weave through corridor)
        if (!this.manual)
        {
            let targetY = this.corridorCenterAt(this.ship.x + 85);
            for (const m of this.hazards)
            {
                if (m.x > this.ship.x - 10 && m.x < this.ship.x + 170 && Math.abs(m.y - targetY) < 52)
                {
                    targetY += m.y > targetY ? -52 : 52;
                }
            }
            this.ship.y = Phaser.Math.Linear(this.ship.y, targetY, 0.12);
            this.ship.x = 220 + Math.sin(time * 0.002) * 35;
        }
        else if (this.pointerTarget)
        {
            this.ship.x = Phaser.Math.Linear(this.ship.x, Phaser.Math.Clamp(this.pointerTarget.x, 80, 680), 0.16);
            this.ship.y = Phaser.Math.Linear(this.ship.y, Phaser.Math.Clamp(this.pointerTarget.y, 100, 500), 0.16);
        }
        else
        {
            const move = 260 * dt;
            if (this.cursors.left.isDown || this.wasd.A.isDown) this.ship.x -= move;
            if (this.cursors.right.isDown || this.wasd.D.isDown) this.ship.x += move;
            if (this.cursors.up.isDown || this.wasd.W.isDown) this.ship.y -= move;
            if (this.cursors.down.isDown || this.wasd.S.isDown) this.ship.y += move;
            this.ship.x = Phaser.Math.Clamp(this.ship.x, 70, 680);
        }

        //  Check corridor wall or mine collision (brief warning flash + safe nudge)
        const col = this.columns[Phaser.Math.Clamp(Math.floor((this.ship.x + this.scrollOffset) / this.colWidth), 0, this.columns.length - 1)];
        let bumped = this.ship.y - 16 < col.topH || this.ship.y + 16 > col.botY;
        for (const m of this.hazards)
        {
            if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, m.x, m.y) < 30)
            {
                bumped = true;
            }
        }

        if (this.hitCooldown > 0)
        {
            this.hitCooldown -= delta;
        }
        if (bumped && this.hitCooldown <= 0)
        {
            this.hitCooldown = 360;
            this.ship.y = Phaser.Math.Clamp(this.ship.y, col.topH + 26, col.botY - 26);
            this.ship.setTint(0xff5555).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(220, () => this.ship.clearTint());
        }

        this.exhaust.emitParticleAt(this.ship.x - 32, this.ship.y, 1);
        this.hudText.setText(`SCROLL: ${this.scrollSpeed} px/s  |  DIST: ${Math.floor(this.distance)} m  |  STARS: ${this.score}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
