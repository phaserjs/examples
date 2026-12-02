class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('dot', 'assets/sprites/yellow_ball.png');
        this.load.image('strawberry', 'assets/games/fruit-catch/strawberry.png');
        this.load.image('apple', 'assets/games/fruit-catch/apple.png');
        this.load.image('banana', 'assets/games/fruit-catch/banana.png');
        this.load.image('pineapple', 'assets/sprites/pineapple.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bgGfx = this.add.graphics().setDepth(1);
        this.timerGfx = this.add.graphics().setDepth(4);
        this.drawCorridors();

        //  Arcade dots lining the bonus corridor
        this.dots = [];
        for (let x = 95; x <= 575; x += 40)
        {
            this.dots.push(this.add.image(x, 420, 'dot').setScale(0.45).setDepth(2));
            this.dots.push(this.add.image(x, 190, 'dot').setScale(0.45).setDepth(2));
        }

        //  Escalating classic arcade bonus fruit tiers
        this.fruitDefs = [
            { key: 'strawberry', name: 'STRAWBERRY', pts: 300, scale: 1.0, color: '#fb7185' },
            { key: 'apple', name: 'APPLE', pts: 500, scale: 1.0, color: '#f97316' },
            { key: 'banana', name: 'BANANA', pts: 700, scale: 1.0, color: '#fde047' },
            { key: 'pineapple', name: 'PINEAPPLE', pts: 1000, scale: 2.3, color: '#4ade80' }
        ];

        this.buildLegendPanel();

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

        this.player = this.add.sprite(135, 420, 'player', 4).setScale(1.05).setDepth(6);
        this.fruitSprite = this.add.sprite(335, 305, 'strawberry').setDepth(5);
        this.fruitLabel = this.add.text(335, 250, '', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#fde047', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(7);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 80, max: 220 },
            scale: { start: 0.48, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        this.score = 0;
        this.tier = 0;
        this.fruitActive = false;
        this.fruitTimer = 0;
        this.fruitDuration = 4.6;
        this.manualControl = false;

        //  HUD
        this.add.text(400, 26, 'Bonus Fruit', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.scoreText = this.add.text(24, 22, 'SCORE: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.spawnBtn = this.add.text(776, 22, 'SPAWN NEXT FRUIT [SPACE]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.spawnBtn.on('pointerdown', () => this.spawnFruit());

        this.add.text(400, 568, 'Arrows / WASD or Click to rush the glowing Bonus Alcove before the fruit timer runs out!', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.input.keyboard.on('keydown-SPACE', () => this.spawnFruit());
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 70 && p.x < 610)
            {
                this.manualControl = true;
                this.clickTarget = { x: Phaser.Math.Clamp(p.x, 85, 585), y: Phaser.Math.Clamp(p.y, 150, 470) };
            }
        });

        //  Spawn the first Bonus Fruit immediately so the timed item & countdown bar shine right away!
        this.spawnFruit();
    }

    drawCorridors ()
    {
        const g = this.bgGfx;
        g.clear();
        g.fillStyle(0x0c1328, 1);
        g.fillRoundedRect(56, 108, 558, 396, 16);
        g.lineStyle(4, 0x2563eb, 1);
        g.strokeRoundedRect(56, 108, 558, 396, 16);

        //  Maze alcove walls around the central Bonus Pedestal
        g.fillStyle(0x131d3d, 1);
        g.fillRoundedRect(108, 228, 130, 154, 12);
        g.fillRoundedRect(432, 228, 130, 154, 12);
        g.lineStyle(3, 0x3b82f6, 0.9);
        g.strokeRoundedRect(108, 228, 130, 154, 12);
        g.strokeRoundedRect(432, 228, 130, 154, 12);

        //  Bonus alcove pedestal highlight
        g.lineStyle(2, 0xfacc15, 0.5);
        g.strokeCircle(335, 305, 58);
    }

    buildLegendPanel ()
    {
        const g = this.bgGfx;
        g.fillStyle(0x0f172a, 0.95);
        g.fillRoundedRect(628, 108, 148, 396, 12);
        g.lineStyle(2, 0x334155, 1);
        g.strokeRoundedRect(628, 108, 148, 396, 12);

        this.add.text(702, 132, 'BONUS TABLE', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#94a3b8'
        }).setOrigin(0.5).setDepth(5);

        this.legendRows = [];
        for (let i = 0; i < this.fruitDefs.length; i++)
        {
            const f = this.fruitDefs[i];
            const y = 192 + i * 82;
            const icon = this.add.image(664, y, f.key).setScale(f.scale * 0.65).setDepth(5);
            const txt = this.add.text(700, y, `+${f.pts}`, {
                fontFamily: 'Arial', fontSize: '17px', fontStyle: 'bold', color: f.color
            }).setOrigin(0, 0.5).setDepth(5);
            this.legendRows.push({ icon, txt, y });
        }
    }

    spawnFruit ()
    {
        const def = this.fruitDefs[this.tier % this.fruitDefs.length];
        this.currentFruit = def;
        this.fruitActive = true;
        this.fruitTimer = this.fruitDuration;

        this.fruitSprite.setTexture(def.key).setScale(def.scale).setPosition(335, 305).setVisible(true).setAlpha(1);
        this.fruitLabel.setText(`${def.name}  +${def.pts}`).setColor(def.color).setVisible(true);

        this.tweens.killTweensOf(this.fruitSprite);
        this.tweens.add({
            targets: this.fruitSprite,
            y: 295,
            duration: 500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        //  Highlight active row in Bonus Table
        for (let i = 0; i < this.legendRows.length; i++)
        {
            const active = i === (this.tier % this.fruitDefs.length);
            this.legendRows[i].txt.setAlpha(active ? 1 : 0.65);
            this.legendRows[i].icon.setAlpha(active ? 1 : 0.72);
        }
    }

    showPopup (x, y, txt, color)
    {
        const t = this.add.text(x, y, txt, {
            fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold',
            color, stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);
        this.tweens.add({ targets: t, y: y - 46, alpha: 0, duration: 850, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        let vx = 0;
        let vy = 0;
        if (this.cursors.left.isDown || this.wasd.A.isDown) { vx = -230; this.manualControl = true; this.clickTarget = null; }
        else if (this.cursors.right.isDown || this.wasd.D.isDown) { vx = 230; this.manualControl = true; this.clickTarget = null; }
        if (this.cursors.up.isDown || this.wasd.W.isDown) { vy = -230; this.manualControl = true; this.clickTarget = null; }
        else if (this.cursors.down.isDown || this.wasd.S.isDown) { vy = 230; this.manualControl = true; this.clickTarget = null; }

        if (this.manualControl && this.clickTarget)
        {
            const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.clickTarget.x, this.clickTarget.y);
            if (d > 8)
            {
                const a = Math.atan2(this.clickTarget.y - this.player.y, this.clickTarget.x - this.player.x);
                vx = Math.cos(a) * 235;
                vy = Math.sin(a) * 235;
            }
        }
        else if (!this.manualControl)
        {
            //  Auto-player runs along the dot lane then detours into the central Bonus Alcove when fruit spawns!
            let gx = 140 + ((time * 0.14) % 420);
            let gy = 420;
            if (this.fruitActive && this.fruitTimer < 3.6)
            {
                gx = 335;
                gy = 305;
            }
            const a = Math.atan2(gy - this.player.y, gx - this.player.x);
            const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, gx, gy);
            if (d > 8)
            {
                vx = Math.cos(a) * 195;
                vy = Math.sin(a) * 195;
            }
        }

        this.player.x = Phaser.Math.Clamp(this.player.x + vx * dt, 85, 585);
        this.player.y = Phaser.Math.Clamp(this.player.y + vy * dt, 140, 470);

        if (vx < -5)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (vx > 5)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn');
        }

        //  Collect regular dots along the lane
        for (const d of this.dots)
        {
            if (d.visible && Phaser.Math.Distance.Between(this.player.x, this.player.y, d.x, d.y) < 22)
            {
                d.setVisible(false);
                this.score += 10;
                this.scoreText.setText(`SCORE: ${this.score}`);
            }
        }

        //  Timed Bonus Fruit logic & visual countdown ring + bar
        this.timerGfx.clear();
        if (this.fruitActive)
        {
            this.fruitTimer -= dt;
            const pct = Phaser.Math.Clamp(this.fruitTimer / this.fruitDuration, 0, 1);

            //  Radial shrinking timer ring around the fruit
            this.timerGfx.lineStyle(5, pct < 0.3 ? 0xfb7185 : 0xfacc15, 0.9);
            this.timerGfx.beginPath();
            this.timerGfx.arc(335, 305, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct, false);
            this.timerGfx.strokePath();

            //  Horizontal countdown bar below the fruit
            this.timerGfx.fillStyle(0x0f172a, 0.95);
            this.timerGfx.fillRoundedRect(265, 366, 140, 14, 5);
            this.timerGfx.fillStyle(pct < 0.3 ? 0xfb7185 : 0xfacc15, 1);
            this.timerGfx.fillRoundedRect(267, 368, 136 * pct, 10, 4);

            //  Flash fruit during its final second
            if (this.fruitTimer < 1.1)
            {
                this.fruitSprite.setAlpha(Math.floor(time / 90) % 2 === 0 ? 1 : 0.3);
            }

            //  Grabbed in time!
            if (Phaser.Math.Distance.Between(this.player.x, this.player.y, 335, 305) < 42)
            {
                this.fruitActive = false;
                this.fruitSprite.setVisible(false);
                this.fruitLabel.setVisible(false);
                this.score += this.currentFruit.pts;
                this.scoreText.setText(`SCORE: ${this.score}`);
                this.sparks.explode(24, 335, 305);
                this.showPopup(335, 290, `+${this.currentFruit.pts}!`, this.currentFruit.color);
                this.tier++;
                this.time.delayedCall(1200, () =>
                {
                    for (const d of this.dots) d.setVisible(true);
                    this.spawnFruit();
                });
            }
            else if (this.fruitTimer <= 0)
            {
                //  Expired!
                this.fruitActive = false;
                this.fruitSprite.setVisible(false);
                this.fruitLabel.setVisible(false);
                this.showPopup(335, 290, 'EXPIRED!', '#94a3b8');
                this.tier++;
                this.time.delayedCall(1100, () => this.spawnFruit());
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090e1f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
