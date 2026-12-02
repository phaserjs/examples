class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('lander', 'assets/sprites/ufo.png');
        this.load.spritesheet('human', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.image(400, 300, 'bg');
        this.terrainGfx = this.add.graphics().setDepth(2);
        this.beamGfx = this.add.graphics().setDepth(4);
        this.radarGfx = this.add.graphics().setDepth(10);

        this.ship = this.physics.add.sprite(175, 290, 'ship').setScale(1.35).setDepth(6);
        this.ship.setCollideWorldBounds(true);

        this.bullets = this.physics.add.group();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'red', 'white' ],
            speed: { min: 70, max: 220 },
            scale: { start: 0.45, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        this.score = 0;
        this.savedCount = 0;
        this.facing = 1;
        this.carrying = null;
        this.planetLost = false;
        this.manualControl = false;
        this.lastShot = 0;

        this.drawTerrain(0x22c55e);

        //  HUD
        this.add.text(400, 26, 'Rescue the Humans', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.humanText = this.add.text(24, 22, 'HUMANS: 5 / 5', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.scoreText = this.add.text(776, 22, 'SAVED: 0  •  SCORE: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10);

        this.alertText = this.add.text(400, 102, 'LANDER ABDUCTING HUMAN — SHOOT IT AND CATCH THEM MID-AIR!', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#f472b6', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 568, 'Arrows / WASD to fly  •  Space / Click to fire laser  •  Catch falling humans & return them to the ground', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('human', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });

            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'human', frame: 4 } ],
                frameRate: 20
            });

            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('human', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.initWorld();

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 70)
            {
                this.manualControl = true;
                this.fireLaser(this.time.now);
            }
        });
    }

    drawTerrain (color)
    {
        const g = this.terrainGfx;
        g.clear();
        const pts = [ 0, 520, 90, 488, 175, 514, 270, 476, 360, 518, 460, 482, 560, 515, 670, 478, 750, 512, 800, 496 ];
        g.lineStyle(3, color, 0.9);
        g.beginPath();
        g.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2)
        {
            g.lineTo(pts[i], pts[i + 1]);
        }
        g.strokePath();

        g.fillStyle(color, 0.14);
        g.beginPath();
        g.moveTo(0, 600);
        for (let i = 0; i < pts.length; i += 2)
        {
            g.lineTo(pts[i], pts[i + 1]);
        }
        g.lineTo(800, 600);
        g.closePath();
        g.fillPath();
    }

    initWorld ()
    {
        this.planetLost = false;
        this.carrying = null;
        this.bg.clearTint();
        this.drawTerrain(0x22c55e);

        if (this.humans) this.humans.forEach((h) => h.sprite.destroy());
        if (this.landers) this.landers.forEach((l) => l.sprite.destroy());

        //  5 colonists patrolling the surface
        const xs = [ 130, 275, 425, 565, 685 ];
        this.humans = xs.map((x) => ({
            sprite: this.add.sprite(x, 512, 'human', 4).setScale(0.75).setDepth(5),
            state: 'ground', //  ground | abducted | falling | carried | lost
            vy: 0,
            walkDir: Phaser.Math.RND.pick([ -1, 1 ])
        }));

        //  3 Alien Landers; the middle one is ALREADY abducting human #3 mid-air at startup!
        this.landers = [
            this.makeLander(565, 290, this.humans[3], 'abducting'),
            this.makeLander(275, 165, this.humans[1], 'descending'),
            this.makeLander(685, 140, this.humans[4], 'descending')
        ];

        this.humans[3].state = 'abducted';
        this.humans[3].sprite.setPosition(565, 336);
        this.ship.setPosition(220, 290);
        this.fireLaser(0, 320, 290);
        this.updateHud();
    }

    makeLander (x, y, target, state)
    {
        return {
            sprite: this.add.sprite(x, y, 'lander').setScale(1.75).setTint(0x4ade80).setDepth(5),
            target,
            state, //  descending | abducting | mutant | dead
            speed: 78
        };
    }

    fireLaser (time, x = this.ship.x + this.facing * 28, y = this.ship.y)
    {
        this.lastShot = time;
        const b = this.bullets.create(x, y, 'bullet').setScale(3.6, 1.3).setAngle(90).setTint(0x38bdf8);
        b.setVelocityX(this.facing * 680);
    }

    showPopup (x, y, txt, color)
    {
        const t = this.add.text(x, y, txt, {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color, stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(12);
        this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 750, onComplete: () => t.destroy() });
    }

    updateHud ()
    {
        const alive = this.humans.filter((h) => h.state !== 'lost').length;
        this.humanText.setText(`HUMANS: ${alive} / ${this.humans.length}`);
        this.humanText.setColor(alive <= 1 ? '#fb7185' : '#4ade80');
        this.scoreText.setText(`SAVED: ${this.savedCount}  •  SCORE: ${this.score}`);

        if (alive === 0 && !this.planetLost)
        {
            this.planetLost = true;
            this.bg.setTint(0x7f1d1d);
            this.drawTerrain(0xef4444);
            this.alertText.setText('ALL HUMANS LOST — PLANET DESTROYED, MUTANT SWARM!').setColor('#ff3b5c');
            this.time.delayedCall(2800, () => this.initWorld());
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        const leftDown = this.cursors.left.isDown || this.wasd.A.isDown;
        const rightDown = this.cursors.right.isDown || this.wasd.D.isDown;
        const upDown = this.cursors.up.isDown || this.wasd.W.isDown;
        const downDown = this.cursors.down.isDown || this.wasd.S.isDown;

        if (leftDown || rightDown || upDown || downDown || this.spaceKey.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vx = (rightDown ? 320 : 0) - (leftDown ? 320 : 0);
            const vy = (downDown ? 260 : 0) - (upDown ? 260 : 0);
            this.ship.setVelocity(vx, vy);
            if (vx !== 0) { this.facing = Math.sign(vx); this.ship.setFlipX(this.facing < 0); }
            if (this.spaceKey.isDown && time - this.lastShot > 200) this.fireLaser(time);
        }
        else
        {
            //  Auto-defender prioritizes: (1) deliver carried human, (2) catch falling human, (3) shoot abducting lander
            const falling = this.humans.find((h) => h.state === 'falling');
            const abductor = this.landers.find((l) => l.state === 'abducting');
            let tx = 360;
            let ty = 260;

            if (this.carrying)
            {
                tx = this.ship.x;
                ty = 496;
            }
            else if (falling)
            {
                tx = falling.sprite.x;
                ty = falling.sprite.y - 16;
            }
            else if (abductor)
            {
                tx = abductor.sprite.x > 400 ? abductor.sprite.x - 220 : abductor.sprite.x + 220;
                ty = abductor.sprite.y;
                this.facing = abductor.sprite.x > this.ship.x ? 1 : -1;
                this.ship.setFlipX(this.facing < 0);
                if (Math.abs(this.ship.y - abductor.sprite.y) < 35 && time - this.lastShot > 460)
                {
                    this.fireLaser(time);
                }
            }

            this.ship.x = Phaser.Math.Linear(this.ship.x, Phaser.Math.Clamp(tx, 60, 740), 0.06);
            this.ship.y = Phaser.Math.Linear(this.ship.y, Phaser.Math.Clamp(ty, 130, 505), 0.07);
        }

        this.ship.y = Phaser.Math.Clamp(this.ship.y, 120, 512);
        this.beamGfx.clear();

        //  Update Landers & Abduction beams
        for (const l of this.landers)
        {
            if (l.state === 'dead') continue;
            const sp = l.sprite;

            if (l.state === 'descending')
            {
                if (!l.target || l.target.state !== 'ground')
                {
                    l.target = this.humans.find((h) => h.state === 'ground') || null;
                }
                if (l.target)
                {
                    sp.x += Math.sign(l.target.sprite.x - sp.x) * 75 * dt;
                    sp.y += 65 * dt;
                    if (Phaser.Math.Distance.Between(sp.x, sp.y, l.target.sprite.x, l.target.sprite.y) < 42)
                    {
                        l.state = 'abducting';
                        l.target.state = 'abducted';
                        this.alertText.setText('LANDER ABDUCTING HUMAN — SHOOT IT AND CATCH THEM MID-AIR!').setColor('#f472b6');
                    }
                }
            }
            else if (l.state === 'abducting')
            {
                sp.y -= 44 * dt;
                l.target.sprite.setPosition(sp.x, sp.y + 44);

                //  Glowing abduction tether
                this.beamGfx.lineStyle(4, 0xf472b6, 0.78);
                this.beamGfx.lineBetween(sp.x, sp.y + 14, l.target.sprite.x, l.target.sprite.y - 12);

                if (sp.y <= 122)
                {
                    //  Escaped with human -> turns into fast crimson MUTANT!
                    l.target.state = 'lost';
                    l.target.sprite.setVisible(false);
                    l.state = 'mutant';
                    sp.setTint(0xff3b5c);
                    this.showPopup(sp.x, sp.y + 20, 'MUTANT!', '#ff3b5c');
                    this.updateHud();
                }
            }
            else if (l.state === 'mutant')
            {
                const ang = Math.atan2(this.ship.y - sp.y, this.ship.x - sp.x);
                sp.x += Math.cos(ang) * 145 * dt;
                sp.y += Math.sin(ang) * 145 * dt;
            }
        }

        //  Update Humans (walking, falling, carried)
        for (const h of this.humans)
        {
            if (h.state === 'ground')
            {
                h.sprite.x += h.walkDir * 16 * dt;
                if (h.sprite.x < 75 || h.sprite.x > 725) h.walkDir *= -1;
                h.sprite.anims.play(h.walkDir < 0 ? 'dude-left' : 'dude-right', true);
            }
            else if (h.state === 'abducted')
            {
                h.sprite.anims.play('dude-turn');
            }
            else if (h.state === 'falling')
            {
                h.sprite.anims.play('dude-turn');
                h.vy += 120 * dt;
                h.sprite.y += h.vy * dt;

                //  Mid-air catch by player ship!
                if (!this.carrying && Phaser.Math.Distance.Between(this.ship.x, this.ship.y, h.sprite.x, h.sprite.y) < 42)
                {
                    this.carrying = h;
                    h.state = 'carried';
                    this.alertText.setText('HUMAN CAUGHT! FLY LOW TO RETURN THEM TO THE SURFACE!').setColor('#38bdf8');
                    this.showPopup(h.sprite.x, h.sprite.y - 16, 'CAUGHT!', '#38bdf8');
                }
                else if (h.sprite.y >= 512)
                {
                    h.sprite.y = 512;
                    h.state = 'ground';
                    h.vy = 0;
                }
            }
            else if (h.state === 'carried')
            {
                h.sprite.anims.play('dude-turn');
                h.sprite.setPosition(this.ship.x, this.ship.y + 30);
                if (h.sprite.y >= 502)
                {
                    h.sprite.y = 512;
                    h.state = 'ground';
                    this.carrying = null;
                    this.savedCount++;
                    this.score += 500;
                    this.sparks.explode(16, h.sprite.x, h.sprite.y);
                    this.showPopup(h.sprite.x, h.sprite.y - 24, 'SAVED! +500', '#4ade80');
                    this.alertText.setText('COLONIST SAFELY RETURNED TO PLANET SURFACE!').setColor('#4ade80');
                    this.updateHud();
                }
            }
        }

        //  Laser vs Lander collisions
        this.bullets.children.forEach((b) =>
        {
            if (b.x < -20 || b.x > 820) { b.destroy(); return; }
            for (const l of this.landers)
            {
                if (l.state === 'dead') continue;
                if (Phaser.Math.Distance.Between(b.x, b.y, l.sprite.x, l.sprite.y) < 30)
                {
                    this.sparks.explode(18, l.sprite.x, l.sprite.y);
                    this.score += 150;
                    if (l.state === 'abducting' && l.target)
                    {
                        l.target.state = 'falling';
                        l.target.vy = 15;
                        this.alertText.setText('LANDER DESTROYED — CATCH THE FALLING HUMAN!').setColor('#facc15');
                    }
                    l.state = 'dead';
                    l.sprite.setVisible(false);
                    b.destroy();
                    this.updateHud();

                    //  Respawn a fresh lander from the top to keep the rescue action rolling
                    this.time.delayedCall(2600, () =>
                    {
                        if (this.planetLost) return;
                        const groundHuman = this.humans.find((h) => h.state === 'ground');
                        if (groundHuman)
                        {
                            l.state = 'descending';
                            l.target = groundHuman;
                            l.sprite.setPosition(Phaser.Math.Between(140, 660), 125).setTint(0x4ade80).setVisible(true);
                        }
                    });
                    break;
                }
            }
        });

        //  Draw mini Defender radar strip at top-center
        this.radarGfx.clear();
        this.radarGfx.fillStyle(0x0f172a, 0.88);
        this.radarGfx.fillRoundedRect(250, 56, 300, 26, 5);
        this.radarGfx.lineStyle(1.5, 0x38bdf8, 0.7);
        this.radarGfx.strokeRoundedRect(250, 56, 300, 26, 5);
        for (const h of this.humans)
        {
            if (h.state === 'lost') continue;
            this.radarGfx.fillStyle(0x4ade80, 1);
            this.radarGfx.fillRect(254 + (h.sprite.x / 800) * 292, 58 + (h.sprite.y / 600) * 22, 3, 4);
        }
        for (const l of this.landers)
        {
            if (l.state === 'dead') continue;
            this.radarGfx.fillStyle(l.state === 'mutant' ? 0xff3b5c : 0xf472b6, 1);
            this.radarGfx.fillRect(254 + (l.sprite.x / 800) * 292, 58 + (l.sprite.y / 600) * 22, 4, 4);
        }
        this.radarGfx.fillStyle(0xffffff, 1);
        this.radarGfx.fillRect(254 + (this.ship.x / 800) * 292, 58 + (this.ship.y / 600) * 22, 5, 3);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c0b22',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
