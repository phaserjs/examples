//  ============================================================================
//  CITY BOMB (VERSION II)
//  Reimagined in Phaser 4.3 from the 1983 Atari 400/800 BASIC type-in listing
//  "City Bomb" by Paul Bunn (January 1983), published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 64-67.
//
//  Your aircraft has lost engine power and descends one altitude band every
//  pass across the skyline! Drop bombs (one active at a time, blasting up to
//  5 stories per drop) to clear a runway before you touch down!
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        //  Twilight dusk sky with twinkling stars via Phaser 4.3 Sky Game Object
        if (this.renderer.type === Phaser.WEBGL && this.add.sky)
        {
            const sky = this.add.sky([ 0x0b1033, [ 0x2a1b54, 42 ], [ 0x9b2c5c, 74 ], 0xff9e5e ]).setBandHeight(18);
            sky.addStars({
                count: 130,
                layers: 1,
                color: 0xffffff,
                farColor: 0xfde68a,
                size: 2,
                farSize: 1
            });
        }
        else
        {
            this.cameras.main.setBackgroundColor('#2a1b54');
        }

        this.gfx = this.add.graphics().setDepth(4);
        this.hudGfx = this.add.graphics().setDepth(10);

        if (!this.textures.exists('bombSpark'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(4, 4, 4);
            tex.generateTexture('bombSpark', 8, 8);
            tex.destroy();
        }

        this.boomEmitter = this.add.particles(0, 0, 'bombSpark', {
            speed: { min: 60, max: 230 },
            angle: { min: 190, max: 350 },
            scale: { start: 1.2, end: 0 },
            lifespan: 550,
            gravityY: 320,
            tint: [ 0xffe066, 0xff7b00, 0xff3b30, 0xf8fafc ],
            emitting: false
        }).setDepth(8);

        //  Grid constants (20 wide city columns x crisp 20px stories)
        this.cols = 20;
        this.colWidth = 36;
        this.cityLeft = 40;
        this.groundY = 540;
        this.storyH = 22;

        //  HUD
        this.add.text(20, 14, 'CITY BOMB', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.modeBadge = this.add.text(154, 17, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#0b1033',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        this.levelText = this.add.text(400, 16, 'SKILL LEVEL: 1 / 9', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5, 0).setDepth(12);

        this.scoreText = this.add.text(780, 16, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(1, 0).setDepth(12);

        this.bannerText = this.add.text(400, 212, '', {
            fontFamily: 'monospace',
            fontSize: '34px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#0b1033',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.subBannerText = this.add.text(400, 266, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0b1033',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.add.text(400, 574, 'SPACE / CLICK: Drop Bomb (Blasts up to 5 Stories!)   |   1-9: Pick Skill Level   |   R: Restart', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(12);

        //  Controls
        this.keys = this.input.keyboard.addKeys('SPACE,R');
        this.keys.SPACE.on('down', () => this.handleDropAction());
        this.keys.R.on('down', () => this.startSession(false, 1));

        //  Allow selecting skill level 1..9 directly just like original line 100
        this.input.keyboard.on('keydown', (event) =>
        {
            if (event.key >= '1' && event.key <= '9')
            {
                this.startSession(false, parseInt(event.key, 10));
            }
        });

        this.input.on('pointerdown', () => this.handleDropAction());

        this.bestScore = 0;
        this.startSession(true, 3);
    }

    startSession (isAutoDemo, startLevel)
    {
        this.autoDemo = isAutoDemo;
        this.modeBadge.setVisible(isAutoDemo);
        this.score = 0;
        this.level = startLevel;
        this.setupCity();
    }

    setupCity ()
    {
        this.state = 'flying';
        this.resultDelay = 0;

        //  Building heights scale with skill level (original: max = level + 3 stories)
        const maxStories = Math.min(13, this.level + 4);
        const palettes = [ 0x334155, 0x3b4252, 0x2e3440, 0x3f3c5c, 0x2b3a4a ];

        this.buildings = [];

        for (let c = 0; c < this.cols; c++)
        {
            //  Keep extreme edges slightly lower so the very first sweep is dramatic & fair
            const edgeCap = (c === 0 || c === this.cols - 1) ? Math.max(2, maxStories - 3) : maxStories;
            const stories = Phaser.Math.Between(2, edgeCap);

            this.buildings.push({
                col: c,
                x: this.cityLeft + c * this.colWidth,
                stories,
                color: palettes[c % palettes.length],
                windowSeed: Phaser.Math.Between(1, 9999)
            });
        }

        //  Bomber starts high left and descends 1 story per pass across the skyline
        this.plane = {
            x: this.autoDemo ? 240 : 40,
            y: this.autoDemo ? 168 : 96,
            speed: 220 + this.level * 14
        };

        this.bomb = null;
        this.shockwaves = [];

        if (this.autoDemo)
        {
            this.dropBomb();
        }

        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
        this.refreshHud();
    }

    handleDropAction ()
    {
        if (this.autoDemo)
        {
            this.startSession(false, 1);

            return;
        }

        if (this.state === 'crashed')
        {
            this.startSession(false, this.level);

            return;
        }

        if (this.state === 'flying')
        {
            this.dropBomb();
        }
    }

    dropBomb ()
    {
        if (this.bomb)
        {
            return;
        }

        const col = Math.floor((this.plane.x - this.cityLeft) / this.colWidth);

        if (col < 0 || col >= this.cols)
        {
            return;
        }

        this.bomb = {
            col,
            x: this.cityLeft + col * this.colWidth + this.colWidth * 0.5,
            y: this.plane.y + 14,
            vy: 360,
            hitsLeft: 5
        };
    }

    refreshHud ()
    {
        this.levelText.setText(`SKILL LEVEL: ${this.level} / 9`);
        this.scoreText.setText(`SCORE: ${this.score}`);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        //  Update expanding shockwave rings
        for (let i = this.shockwaves.length - 1; i >= 0; i--)
        {
            const sw = this.shockwaves[i];
            sw.r += 110 * dt;
            sw.alpha -= 2.2 * dt;

            if (sw.alpha <= 0)
            {
                this.shockwaves.splice(i, 1);
            }
        }

        if (this.state === 'flying')
        {
            //  Move plane left to right; wrap and descend 1 full story on right edge
            this.plane.x += this.plane.speed * dt;

            if (this.plane.x > 792)
            {
                this.plane.x = 12;
                this.plane.y += this.storyH;
            }

            //  Auto-demo drops bombs cleanly over the tallest building under the nose
            if (this.autoDemo && !this.bomb)
            {
                const col = Math.floor((this.plane.x - this.cityLeft) / this.colWidth);

                if (col >= 0 && col < this.cols && this.buildings[col].stories > 0)
                {
                    const targetTopY = this.groundY - this.buildings[col].stories * this.storyH;

                    if (targetTopY - this.plane.y < 230 || this.buildings[col].stories >= 4)
                    {
                        this.dropBomb();
                    }
                }
            }

            //  Update falling bomb (blasts up to 5 stories per drop, matching line 5020!)
            if (this.bomb)
            {
                this.bomb.y += this.bomb.vy * dt;
                const bld = this.buildings[this.bomb.col];

                if (bld && bld.stories > 0)
                {
                    const roofY = this.groundY - bld.stories * this.storyH;

                    if (this.bomb.y >= roofY)
                    {
                        bld.stories--;
                        this.bomb.hitsLeft--;
                        this.score += 25;

                        if (!this.autoDemo)
                        {
                            this.bestScore = Math.max(this.bestScore, this.score);
                        }

                        this.boomEmitter.explode(14, this.bomb.x, roofY + 8);
                        this.shockwaves.push({ x: this.bomb.x, y: roofY + 8, r: 6, alpha: 0.9 });
                        this.refreshHud();

                        if (this.bomb.hitsLeft <= 0)
                        {
                            this.bomb = null;
                        }
                    }
                }

                if (this.bomb && this.bomb.y >= this.groundY)
                {
                    this.boomEmitter.explode(8, this.bomb.x, this.groundY - 2);
                    this.bomb = null;
                }
            }

            //  Check plane collision against skyline roofs
            const noseCol = Math.floor((this.plane.x + 14 - this.cityLeft) / this.colWidth);

            if (noseCol >= 0 && noseCol < this.cols)
            {
                const bld = this.buildings[noseCol];

                if (bld.stories > 0)
                {
                    const roofY = this.groundY - bld.stories * this.storyH;

                    if (this.plane.y + 8 >= roofY)
                    {
                        if (this.autoDemo)
                        {
                            this.setupCity();
                        }
                        else
                        {
                            this.triggerCrash();
                        }

                        return;
                    }
                }
            }

            //  Safe touchdown when reaching street level past mid-runway (original line 300)
            if (this.plane.y >= this.groundY - 14 && this.plane.x >= 520)
            {
                this.plane.y = this.groundY - 12;
                this.state = 'landed';
                this.resultDelay = this.autoDemo ? 1.1 : 1.9;
                this.score += 500 * this.level;

                if (!this.autoDemo)
                {
                    this.bestScore = Math.max(this.bestScore, this.score);
                    this.boomEmitter.explode(36, this.plane.x, this.plane.y - 10);
                    this.bannerText.setText('LANDED SAFELY!').setColor('#4ade80').setVisible(true);
                    this.subBannerText.setText(`LEVEL ${this.level} CLEAR  +${500 * this.level} BONUS`).setVisible(true);
                }

                this.refreshHud();
            }
        }
        else if (this.state === 'landed')
        {
            this.resultDelay -= dt;

            if (this.resultDelay <= 0)
            {
                if (this.autoDemo)
                {
                    this.setupCity();
                }
                else
                {
                    this.level = Math.min(9, this.level + 1);
                    this.setupCity();
                }
            }
        }

        this.drawCityScene(time);
    }

    triggerCrash ()
    {
        this.state = 'crashed';
        this.bomb = null;
        this.cameras.main.shake(280, 0.016);
        this.boomEmitter.explode(42, this.plane.x, this.plane.y);

        this.bannerText.setText('CRASHED!').setColor('#ff4d6d').setVisible(true);
        this.subBannerText.setText(`SCORE: ${this.score}   (BEST: ${this.bestScore})\nPRESS SPACE OR CLICK TO RETRY LEVEL ${this.level}`).setVisible(true);
    }

    drawCityScene (time)
    {
        const g = this.gfx;
        const hud = this.hudGfx;

        g.clear();
        hud.clear();

        //  Street avenue asphalt & glowing streetlamps
        g.fillStyle(0x111827, 1);
        g.fillRect(0, this.groundY, 800, 22);
        g.fillStyle(0xffe066, 0.55);

        for (let rx = 24; rx < 780; rx += 46)
        {
            g.fillRoundedRect(rx, this.groundY + 9, 24, 3, 1.5);
        }

        //  Draw all 20 buildings with lit windows
        for (const b of this.buildings)
        {
            if (b.stories <= 0)
            {
                continue;
            }

            const h = b.stories * this.storyH;
            const topY = this.groundY - h;

            g.fillStyle(b.color, 1);
            g.fillRoundedRect(b.x + 2, topY, this.colWidth - 4, h, { tl: 4, tr: 4, bl: 0, br: 0 });
            g.lineStyle(1.5, 0x64748b, 0.5);
            g.strokeRect(b.x + 2, topY, this.colWidth - 4, h);

            //  Illuminated apartment/office windows per story
            for (let s = 0; s < b.stories; s++)
            {
                const wy = topY + s * this.storyH + 6;

                for (let w = 0; w < 3; w++)
                {
                    const lit = ((b.windowSeed + s * 13 + w * 7) % 5) !== 0;

                    if (lit)
                    {
                        const warm = ((b.windowSeed + s + w) % 3) !== 0;
                        g.fillStyle(warm ? 0xffe066 : 0x7dd3fc, 0.85);
                        g.fillRoundedRect(b.x + 6 + w * 9, wy, 5, 10, 1.5);
                    }
                }
            }
        }

        //  Subtle bomb drop guide line when ready
        if (this.state === 'flying' && !this.bomb)
        {
            g.lineStyle(1, 0xffe066, 0.2);
            g.lineBetween(this.plane.x, this.plane.y + 12, this.plane.x, this.groundY);
        }

        //  Falling bomb
        if (this.bomb)
        {
            const bx = this.bomb.x;
            const by = this.bomb.y;

            g.fillStyle(0xff4d6d, 1);
            g.fillTriangle(bx - 6, by - 10, bx + 6, by - 10, bx, by - 2);
            g.fillStyle(0xe2e8f0, 1);
            g.fillEllipse(bx, by + 2, 10, 16);
            g.fillStyle(0xffe066, 1);
            g.fillCircle(bx, by + 8, 3);
        }

        //  Shockwave rings
        for (const sw of this.shockwaves)
        {
            g.lineStyle(3, 0xffe066, sw.alpha);
            g.strokeCircle(sw.x, sw.y, sw.r);
        }

        //  Bomber jet silhouette with glowing afterburner
        if (this.state !== 'crashed')
        {
            const px = this.plane.x;
            const py = this.plane.y;
            const flame = 10 + Math.sin(time * 0.05) * 4;

            //  Afterburner
            g.fillStyle(0x38bdf8, 0.85);
            g.fillTriangle(px - 22, py - 3, px - 22, py + 4, px - 22 - flame, py + 0.5);

            //  Tail fin & fuselage
            g.fillStyle(0xef4444, 1);
            g.fillTriangle(px - 20, py, px - 10, py, px - 24, py - 12);

            g.fillLinearGradient(px - 22, py - 6, px - 22, py + 8, [ 0xf8fafc, 0x94a3b8 ]);
            g.fillRoundedRect(px - 22, py - 5, 44, 11, 5);

            //  Cockpit & wing
            g.fillStyle(0x38e8ff, 0.95);
            g.fillRoundedRect(px + 4, py - 8, 12, 6, 3);
            g.fillStyle(0x475569, 1);
            g.fillRoundedRect(px - 8, py + 3, 20, 4, 2);
        }

        //  HUD top/bottom bars
        hud.fillStyle(0x090d1f, 0.8);
        hud.fillRect(0, 0, 800, 46);
        hud.fillRect(0, 558, 800, 42);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1033',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
