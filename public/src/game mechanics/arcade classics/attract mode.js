class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('e1', 'assets/sprites/bsquadron1.png');
        this.load.image('e2', 'assets/sprites/bsquadron2.png');
        this.load.image('e3', 'assets/sprites/bsquadron3.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');
        this.bezelGfx = this.add.graphics().setDepth(14);
        this.drawArcadeBezel();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        //  Shared gameplay entities used by both AI DEMO PLAY and Live 1P Mode!
        this.ship = this.physics.add.sprite(400, 456, 'ship').setScale(1.35).setDepth(6);
        this.ship.setCollideWorldBounds(true);
        this.bullets = this.physics.add.group();
        this.enemies = [];
        this.spawnDemoFormation();

        //  Slide containers for Attract Mode screens 2 (High Scores) & 3 (How to Play)
        this.scoresGroup = this.buildHighScoresScreen();
        this.castGroup = this.buildHowToPlayScreen();

        //  Cabinet Header & Controls
        this.add.text(400, 26, 'Attract Mode', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(15);

        this.modeBadge = this.add.text(24, 22, 'ATTRACT: 1/3 AI DEMO', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(15);

        //  Clickable Attract Screen tabs + Coin toggle
        this.tabBtn = this.add.text(776, 22, 'NEXT SCREEN [TAB]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(15).setInteractive({ useHandCursor: true });

        this.tabBtn.on('pointerdown', () =>
        {
            if (this.playing) this.enterAttract(0);
            else this.setSlide((this.slide + 1) % 3);
        });

        //  Arcade Marquee & Blinking INSERT COIN prompt
        this.marqueeTitle = this.add.text(400, 98, '★  STAR BLASTER  ★', {
            fontFamily: 'Arial', fontSize: '34px', fontStyle: 'bold',
            color: '#fde047', stroke: '#7c2d12', strokeThickness: 6
        }).setOrigin(0.5).setDepth(11);

        this.demoTag = this.add.text(725, 100, 'DEMO PLAY', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#fb7185', backgroundColor: '#0f172a', padding: { x: 8, y: 4 }
        }).setOrigin(1, 0.5).setDepth(11);

        this.coinPrompt = this.add.text(400, 514, 'INSERT COIN  •  PRESS SPACE OR CLICK TO PLAY', {
            fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold',
            color: '#4ade80', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(12).setInteractive({ useHandCursor: true });

        this.coinPrompt.on('pointerdown', () => this.startLiveGame());

        this.add.text(400, 568, 'Cabinet cycles automatically: AI Demo -> High Scores -> How To Play  •  Press Space / Click to Insert Coin!', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(15);

        this.slide = 0; //  0 = AI DEMO, 1 = HIGH SCORES, 2 = HOW TO PLAY
        this.slideTimer = 0;
        this.playing = false;
        this.idleTimer = 0;
        this.score = 0;
        this.lastShot = 0;

        this.setSlide(0);
        this.fireShot(0, 400, 340);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.keyboard.on('keydown-TAB', (ev) =>
        {
            ev.preventDefault();
            if (this.playing) this.enterAttract(0);
            else this.setSlide((this.slide + 1) % 3);
        });
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            if (!this.playing) this.startLiveGame();
        });
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 70 && !this.playing) this.startLiveGame();
        });
    }

    drawArcadeBezel ()
    {
        const g = this.bezelGfx;
        g.clear();
        //  Subtle CRT scanlines inside the cabinet screen
        g.fillStyle(0x000000, 0.14);
        for (let y = 66; y < 544; y += 6)
        {
            g.fillRect(46, y, 708, 2);
        }
        //  Glowing neon arcade monitor frame
        g.lineStyle(4, 0x38bdf8, 0.65);
        g.strokeRoundedRect(44, 62, 712, 482, 16);
    }

    spawnDemoFormation ()
    {
        for (const e of this.enemies) e.destroy();
        this.enemies = [];
        const keys = [ 'e3', 'e2', 'e1' ];
        const tints = [ 0xf472b6, 0x38bdf8, 0x4ade80 ];
        for (let r = 0; r < 3; r++)
        {
            for (let c = 0; c < 6; c++)
            {
                const e = this.add.sprite(195 + c * 82, 165 + r * 54, keys[r])
                    .setScale(0.72).setFlipY(true).setTint(tints[r]).setDepth(5);
                e.setData('baseX', 195 + c * 82);
                e.setData('row', r);
                this.enemies.push(e);
            }
        }
    }

    buildHighScoresScreen ()
    {
        const c = this.add.container(0, 0).setDepth(10);
        const panel = this.add.graphics();
        panel.fillStyle(0x0f172a, 0.88);
        panel.fillRoundedRect(175, 145, 450, 320, 14);
        panel.lineStyle(2, 0xfacc15, 0.75);
        panel.strokeRoundedRect(175, 145, 450, 320, 14);
        c.add(panel);

        c.add(this.add.text(400, 178, 'HALL OF FAME  •  HIGH SCORES', {
            fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5));

        const rows = [
            [ '1ST', 'ACE', '098,400', '#fde047' ],
            [ '2ND', 'RCH', '074,250', '#38bdf8' ],
            [ '3RD', 'PH4', '061,900', '#4ade80' ],
            [ '4TH', 'GLX', '048,100', '#f472b6' ],
            [ '5TH', 'CPU', '032,500', '#cbd5e1' ]
        ];
        rows.forEach((r, idx) =>
        {
            const y = 228 + idx * 44;
            c.add(this.add.text(230, y, `${r[0]}   ${r[1]}`, { fontFamily: 'monospace', fontSize: '22px', fontStyle: 'bold', color: r[3] }));
            c.add(this.add.text(570, y, r[2], { fontFamily: 'monospace', fontSize: '22px', fontStyle: 'bold', color: r[3] }).setOrigin(1, 0));
        });
        return c;
    }

    buildHowToPlayScreen ()
    {
        const c = this.add.container(0, 0).setDepth(10);
        const panel = this.add.graphics();
        panel.fillStyle(0x0f172a, 0.88);
        panel.fillRoundedRect(155, 145, 490, 320, 14);
        panel.lineStyle(2, 0x38bdf8, 0.75);
        panel.strokeRoundedRect(155, 145, 490, 320, 14);
        c.add(panel);

        c.add(this.add.text(400, 178, 'CAST OF CHARACTERS  •  HOW TO PLAY', {
            fontFamily: 'Arial', fontSize: '19px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5));

        const items = [
            { key: 'e3', tint: 0xf472b6, label: 'COMMANDER FLAGSHIP', pts: '= 300 PTS', y: 235 },
            { key: 'e2', tint: 0x38bdf8, label: 'ESCORT FIGHTER', pts: '= 200 PTS', y: 298 },
            { key: 'e1', tint: 0x4ade80, label: 'SCOUT DRONE', pts: '= 100 PTS', y: 361 },
            { key: 'ship', tint: 0xffffff, label: 'YOUR STARFIGHTER', pts: 'ARROWS + SPACE', y: 424 }
        ];
        for (const it of items)
        {
            const sp = this.add.image(215, it.y, it.key).setScale(it.key === 'ship' ? 1.15 : 0.72).setTint(it.tint);
            if (it.key !== 'ship') sp.setFlipY(true);
            c.add(sp);
            c.add(this.add.text(268, it.y, it.label, { fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0, 0.5));
            c.add(this.add.text(612, it.y, it.pts, { fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold', color: '#facc15' }).setOrigin(1, 0.5));
        }
        return c;
    }

    setSlide (idx)
    {
        this.slide = idx;
        this.slideTimer = 0;
        const labels = [ 'ATTRACT: 1/3 AI DEMO', 'ATTRACT: 2/3 HI-SCORES', 'ATTRACT: 3/3 HOW TO PLAY' ];
        this.modeBadge.setText(labels[idx]).setColor('#38bdf8');

        const showDemo = idx === 0;
        this.ship.setVisible(showDemo);
        for (const e of this.enemies) e.setVisible(showDemo && e.active);
        this.demoTag.setVisible(showDemo);
        this.scoresGroup.setVisible(idx === 1);
        this.castGroup.setVisible(idx === 2);
    }

    startLiveGame ()
    {
        this.playing = true;
        this.idleTimer = 0;
        this.score = 0;
        this.scoresGroup.setVisible(false);
        this.castGroup.setVisible(false);
        this.demoTag.setVisible(false);
        this.coinPrompt.setVisible(false);
        this.marqueeTitle.setVisible(false);
        this.ship.setVisible(true);
        this.spawnDemoFormation();
        this.modeBadge.setText('1P PLAYING  •  SCORE: 0').setColor('#4ade80');
        this.tabBtn.setText('RETURN TO ATTRACT [TAB]');
    }

    enterAttract (slideIdx)
    {
        this.playing = false;
        this.marqueeTitle.setVisible(true);
        this.coinPrompt.setVisible(true);
        this.tabBtn.setText('NEXT SCREEN [TAB]');
        this.spawnDemoFormation();
        this.setSlide(slideIdx);
    }

    fireShot (time, x = this.ship.x, y = this.ship.y - 22)
    {
        this.lastShot = time;
        const b = this.bullets.create(x, y, 'bullet').setScale(1.6).setTint(0xfacc15);
        b.setVelocityY(-540);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.bg.tilePositionY -= 38 * dt;

        if (!this.playing)
        {
            //  Blinking arcade INSERT COIN text
            this.coinPrompt.setAlpha(Math.floor(time / 480) % 2 === 0 ? 1 : 0.2);

            //  Cycle between the 3 Attract Mode screens automatically every 4.5s
            this.slideTimer += dt;
            if (this.slideTimer >= 4.5)
            {
                this.setSlide((this.slide + 1) % 3);
            }
        }

        //  Run gameplay loop during Slide 0 (AI Demo) OR Live 1P Mode
        if (this.playing || this.slide === 0)
        {
            if (this.playing)
            {
                const vx = (this.cursors.right.isDown ? 340 : 0) - (this.cursors.left.isDown ? 340 : 0);
                this.ship.setVelocityX(vx);
                this.ship.x = Phaser.Math.Clamp(this.ship.x, 78, 722);

                if (vx !== 0 || this.spaceKey.isDown) this.idleTimer = 0;
                else this.idleTimer += dt;

                if (this.spaceKey.isDown && time - this.lastShot > 220) this.fireShot(time);
                if (this.idleTimer > 7.0) this.enterAttract(0);
            }
            else
            {
                //  AI auto-pilot shows off the game during Attract Mode!
                this.ship.x = 400 + Math.sin(time * 0.0024) * 235;
                if (time - this.lastShot > 420) this.fireShot(time);
            }

            const sway = Math.sin(time * 0.0022) * 58;
            let alive = 0;
            for (const e of this.enemies)
            {
                if (!e.active) continue;
                alive++;
                e.x = e.getData('baseX') + sway;
            }
            if (alive === 0) this.spawnDemoFormation();

            this.bullets.children.forEach((b) =>
            {
                if (b.y < 68) { b.destroy(); return; }
                for (const e of this.enemies)
                {
                    if (e.active && Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y) < 26)
                    {
                        this.sparks.explode(12, e.x, e.y);
                        e.setActive(false).setVisible(false);
                        b.destroy();
                        if (this.playing)
                        {
                            this.score += (3 - e.getData('row')) * 100;
                            this.modeBadge.setText(`1P PLAYING  •  SCORE: ${this.score}`);
                        }
                        break;
                    }
                }
            });
        }
        else
        {
            this.bullets.clear(true, true);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090b18',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
