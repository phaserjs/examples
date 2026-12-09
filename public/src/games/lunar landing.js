//  ============================================================================
//  LUNAR LANDING
//  Reimagined in Phaser 4.3 from the 1983 Atari 400/800 BASIC type-in listing
//  "Lunar Landing" by Paul Dunning, published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 33-38.
//
//  Guide the descent module onto one of three illuminated blue landing pads
//  carved into the lunar ridge. Softer vertical speed and tighter pads earn
//  up to 20x score multipliers plus bonus fuel for the next approach!
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        //  Deep space backdrop + multi-layer starfield via Phaser 4.3 Sky
        if (this.renderer.type === Phaser.WEBGL && this.add.sky)
        {
            const sky = this.add.sky([ 0x030712, [ 0x0b132b, 70 ], 0x16223d ]).setBandHeight(0);
            sky.addStars({
                count: 240,
                layers: 2,
                color: 0xffffff,
                farColor: 0x60a5fa,
                size: 2.2,
                farSize: 1.0,
                speedX: -3
            });
        }
        else
        {
            this.cameras.main.setBackgroundColor('#060b18');
        }

        this.gfx = this.add.graphics().setDepth(4);
        this.hudGfx = this.add.graphics().setDepth(10);

        if (!this.textures.exists('lunarSpark'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(4, 4, 4);
            tex.generateTexture('lunarSpark', 8, 8);
            tex.destroy();
        }

        this.fxEmitter = this.add.particles(0, 0, 'lunarSpark', {
            speed: { min: 40, max: 220 },
            angle: { min: 180, max: 360 },
            scale: { start: 1.2, end: 0 },
            lifespan: 700,
            gravityY: 90,
            tint: [ 0xffe066, 0xff7b00, 0xff4d6d, 0x38e8ff, 0xffffff ],
            emitting: false
        }).setDepth(8);

        //  Define lunar ridge polyline & 3 blue pads matching Paul Dunning's lines 4070-4090
        //  Pad 0 (left low canyon: 10x), Pad 1 (mid tight valley: 20x), Pad 2 (high right ridge: 5x)
        this.pads = [
            { x1: 148, x2: 226, y: 492, mult: 10, label: '10x' },
            { x1: 454, x2: 514, y: 446, mult: 20, label: '20x' },
            { x1: 644, x2: 734, y: 382, mult: 5, label: '5x' }
        ];

        this.terrainPoints = [
            { x: 0, y: 430 },
            { x: 58, y: 386 },
            { x: 106, y: 448 },
            { x: 148, y: 492 },
            { x: 226, y: 492 },
            { x: 274, y: 432 },
            { x: 334, y: 344 },
            { x: 388, y: 392 },
            { x: 428, y: 446 },
            { x: 454, y: 446 },
            { x: 514, y: 446 },
            { x: 556, y: 388 },
            { x: 604, y: 346 },
            { x: 644, y: 382 },
            { x: 734, y: 382 },
            { x: 774, y: 356 },
            { x: 800, y: 390 }
        ];

        this.craters = [
            { x: 82, y: 505, rx: 32, ry: 11 },
            { x: 336, y: 460, rx: 46, ry: 15 },
            { x: 472, y: 512, rx: 38, ry: 12 },
            { x: 640, y: 472, rx: 52, ry: 16 },
            { x: 738, y: 516, rx: 28, ry: 10 }
        ];

        //  HUD text
        this.add.text(18, 12, 'LUNAR LANDING', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.modeBadge = this.add.text(184, 15, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#030712',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        const mono = { fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#e2e8f0' };

        this.scoreText = this.add.text(310, 14, 'SCORE: 0', mono).setDepth(12);
        this.fuelText = this.add.text(468, 14, 'FUEL: 4000', mono).setDepth(12);
        this.timeText = this.add.text(628, 14, 'TIME: 100', mono).setDepth(12);
        this.velText = this.add.text(784, 52, 'VVEL: 0  HVEL: 0', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(1, 0).setDepth(12);

        this.altText = this.add.text(18, 52, 'ALT: 110', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#93c5fd'
        }).setDepth(12);

        //  Pad multiplier labels
        for (const pad of this.pads)
        {
            this.add.text((pad.x1 + pad.x2) * 0.5, pad.y + 12, pad.label, {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#38e8ff'
            }).setOrigin(0.5, 0).setDepth(6);
        }

        this.bannerText = this.add.text(400, 214, '', {
            fontFamily: 'monospace',
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#030712',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.subBannerText = this.add.text(400, 268, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#030712',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.add.text(400, 576, 'UP / W / SPACE: Main Thruster   |   LEFT / RIGHT or A / D: RCS Side Jets   |   R: Restart', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE,R');

        this.keys.R.on('down', () => this.startSession(false));
        this.keys.SPACE.on('down', () =>
        {
            if (this.autoDemo || this.state === 'gameover')
            {
                this.startSession(false);
            }
        });

        this.input.on('pointerdown', () =>
        {
            if (this.autoDemo || this.state === 'gameover')
            {
                this.startSession(false);
            }
        });

        this.bestScore = 0;
        this.startSession(true);
    }

    startSession (isAutoDemo)
    {
        this.autoDemo = isAutoDemo;
        this.modeBadge.setVisible(isAutoDemo);
        this.score = 0;
        this.fuel = 4000;
        this.landings = 0;
        this.spawnLander(isAutoDemo);
    }

    spawnLander (isDemo)
    {
        this.state = 'flying';
        this.missionTime = 100;
        this.resultDelay = 0;
        this.thrustMain = false;
        this.thrustLeft = false;
        this.thrustRight = false;

        this.lander = {
            x: isDemo ? 390 : Phaser.Math.Between(140, 660),
            y: isDemo ? 168 : 96,
            vx: isDemo ? 32 : Phaser.Math.FloatBetween(-26, 26),
            vy: isDemo ? 18 : 8
        };

        this.demoTargetPad = this.pads[1];
        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
    }

    getTerrainHeightAt (x)
    {
        const cx = Phaser.Math.Clamp(x, 0, 800);
        const pts = this.terrainPoints;

        for (let i = 0; i < pts.length - 1; i++)
        {
            const a = pts[i];
            const b = pts[i + 1];

            if (cx >= a.x && cx <= b.x)
            {
                const t = (b.x === a.x) ? 0 : (cx - a.x) / (b.x - a.x);

                return Phaser.Math.Linear(a.y, b.y, t);
            }
        }

        return 460;
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        if (this.autoDemo && (
            this.cursors.up.isDown || this.cursors.left.isDown || this.cursors.right.isDown ||
            this.keys.W.isDown || this.keys.A.isDown || this.keys.D.isDown || this.keys.SPACE.isDown
        ))
        {
            this.startSession(false);

            return;
        }

        if (this.state === 'flying')
        {
            this.thrustMain = false;
            this.thrustLeft = false;
            this.thrustRight = false;

            if (this.autoDemo)
            {
                this.runAutoPilot();
            }
            else
            {
                const pointer = this.input.activePointer;
                this.thrustMain = this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown || pointer.isDown;
                this.thrustLeft = this.cursors.left.isDown || this.keys.A.isDown;
                this.thrustRight = this.cursors.right.isDown || this.keys.D.isDown;
            }

            //  Lunar gravity pulls down; thrusters consume fuel (matching Paul Dunning's ratio)
            const gravity = 46;
            this.lander.vy += gravity * dt;

            if (this.thrustMain && this.fuel >= 20)
            {
                this.lander.vy -= 118 * dt;
                this.fuel = Math.max(0, this.fuel - 260 * dt);
            }
            else
            {
                this.thrustMain = false;
            }

            if (this.thrustLeft && this.fuel >= 5)
            {
                this.lander.vx -= 76 * dt;
                this.fuel = Math.max(0, this.fuel - 65 * dt);
            }
            else
            {
                this.thrustLeft = false;
            }

            if (this.thrustRight && this.fuel >= 5)
            {
                this.lander.vx += 76 * dt;
                this.fuel = Math.max(0, this.fuel - 65 * dt);
            }
            else
            {
                this.thrustRight = false;
            }

            this.lander.x = Phaser.Math.Clamp(this.lander.x + this.lander.vx * dt, 24, 776);
            this.lander.y = Math.max(66, this.lander.y + this.lander.vy * dt);

            //  Countdown mission clock
            this.missionTime = Math.max(0, this.missionTime - dt * 1.4);

            if (this.missionTime <= 0 && !this.autoDemo)
            {
                this.triggerGameOver('TIME EXPIRED!');

                return;
            }

            //  Check ground / pad contact (lander foot sits 20px below center)
            const footY = this.lander.y + 20;
            const groundLeft = this.getTerrainHeightAt(this.lander.x - 14);
            const groundMid = this.getTerrainHeightAt(this.lander.x);
            const groundRight = this.getTerrainHeightAt(this.lander.x + 14);
            const groundY = Math.min(groundLeft, groundMid, groundRight);

            if (footY >= groundY)
            {
                this.lander.y = groundY - 20;
                this.resolveTouchdown();
            }
        }
        else if (this.state === 'landed' || this.state === 'crashed')
        {
            this.resultDelay -= dt;

            if (this.resultDelay <= 0)
            {
                if (this.autoDemo)
                {
                    this.fuel = 4000;
                    this.spawnLander(true);
                }
                else if (this.fuel < 30)
                {
                    this.triggerGameOver('OUT OF FUEL!');
                }
                else
                {
                    this.spawnLander(false);
                }
            }
        }

        //  Refresh telemetry HUD
        const groundBelow = this.getTerrainHeightAt(this.lander.x);
        const altitude = Math.max(0, Math.round((groundBelow - (this.lander.y + 20)) * 0.4));
        const safeV = this.lander.vy < 48;
        const safeH = Math.abs(this.lander.vx) < 34;

        this.scoreText.setText(`SCORE: ${this.score}`);
        this.fuelText.setText(`FUEL: ${Math.round(this.fuel)}`).setColor(this.fuel < 600 ? '#ff595e' : '#e2e8f0');
        this.timeText.setText(`TIME: ${Math.ceil(this.missionTime)}`);
        this.altText.setText(`ALT: ${altitude}m`);
        this.velText
            .setText(`VVEL: ${Math.round(this.lander.vy)}   HVEL: ${Math.round(this.lander.vx)}`)
            .setColor((safeV && safeH) ? '#4ade80' : '#ff595e');

        this.drawWorld(time);
    }

    runAutoPilot ()
    {
        const pad = this.demoTargetPad;
        const targetX = (pad.x1 + pad.x2) * 0.5;
        const dx = targetX - this.lander.x;
        const desiredVx = Phaser.Math.Clamp(dx * 0.55, -55, 55);

        if (this.lander.vx < desiredVx - 6)
        {
            this.thrustRight = true;
        }
        else if (this.lander.vx > desiredVx + 6)
        {
            this.thrustLeft = true;
        }

        const heightAbove = pad.y - (this.lander.y + 20);
        const desiredVy = heightAbove < 90 ? 20 : 42;

        if (this.lander.vy > desiredVy)
        {
            this.thrustMain = true;
        }
    }

    resolveTouchdown ()
    {
        const lx = this.lander.x;
        const hitPad = this.pads.find((p) => lx - 11 >= p.x1 && lx + 11 <= p.x2);
        const safeSpeed = (this.lander.vy < 48 && Math.abs(this.lander.vx) < 34);

        if (hitPad && safeSpeed)
        {
            const softness = Math.max(4, Math.round(50 - this.lander.vy));
            const bonus = softness * hitPad.mult;

            this.state = 'landed';
            this.resultDelay = this.autoDemo ? 1.1 : 1.7;
            this.fxEmitter.explode(26, lx, this.lander.y + 16);

            if (!this.autoDemo)
            {
                this.score += bonus;
                this.landings++;
                this.fuel = Math.min(4000, this.fuel + 500);
                this.bestScore = Math.max(this.bestScore, this.score);

                this.bannerText.setText('EAGLE HAS LANDED!').setColor('#38e8ff').setVisible(true);
                this.subBannerText.setText(`${hitPad.label} PAD BONUS: +${bonus}   (+500 FUEL)`).setVisible(true);
            }
        }
        else
        {
            this.state = 'crashed';
            this.resultDelay = this.autoDemo ? 0.9 : 1.7;
            this.cameras.main.shake(260, 0.015);
            this.fxEmitter.explode(38, lx, this.lander.y);

            if (!this.autoDemo)
            {
                const reason = !hitPad ? 'MISSED THE LANDING PAD!' : 'IMPACT TOO HARD!';
                this.bannerText.setText('CRASHED!').setColor('#ff4d6d').setVisible(true);
                this.subBannerText.setText(`${reason}\nPREPARING NEXT APPROACH...`).setVisible(true);
            }
        }
    }

    triggerGameOver (reason)
    {
        this.state = 'gameover';
        this.bestScore = Math.max(this.bestScore, this.score);
        this.bannerText.setText('GAME OVER').setColor('#ff4d6d').setVisible(true);
        this.subBannerText.setText(`${reason}\nSCORE: ${this.score}   (BEST: ${this.bestScore})\nPRESS SPACE OR CLICK TO LAUNCH AGAIN`).setVisible(true);
    }

    drawWorld (time)
    {
        const g = this.gfx;
        const hud = this.hudGfx;

        g.clear();
        hud.clear();

        //  Distant blue Earth glow above the lunar ridge
        g.fillRadialGradient(118, 152, 8, 52, [
            { color: 0x60a5fa, alpha: 0.7, offset: 0 },
            { color: 0x2563eb, alpha: 0.4, offset: 0.5 },
            { color: 0x1d4ed8, alpha: 0, offset: 1 }
        ]);
        g.fillCircle(118, 152, 52);

        g.fillRadialGradient(110, 146, 2, 26, [ 0x93c5fd, 0x2563eb, 0x0f172a ]);
        g.fillCircle(118, 152, 24);

        //  Lunar terrain polygon fill with crisp slate gradient
        g.fillLinearGradient(0, 340, 0, 560, [ 0x64748b, 0x334155, 0x1e293b ]);
        g.beginPath();
        g.moveTo(0, 565);

        for (const pt of this.terrainPoints)
        {
            g.lineTo(pt.x, pt.y);
        }

        g.lineTo(800, 565);
        g.closePath();
        g.fillPath();

        //  Moon ridge highlight stroke
        g.lineStyle(2.5, 0x94a3b8, 0.9);
        g.strokePoints(this.terrainPoints, false);

        //  Subtle lunar surface craters
        for (const c of this.craters)
        {
            g.fillStyle(0x1e293b, 0.6);
            g.fillEllipse(c.x, c.y, c.rx * 2, c.ry * 2);
            g.lineStyle(1.5, 0x64748b, 0.45);
            g.strokeEllipse(c.x, c.y, c.rx * 2, c.ry * 2);
        }

        //  Three glowing cyan/blue landing pads with pulsing guide lights
        const pulse = 0.55 + 0.45 * Math.sin(time * 0.007);

        for (const pad of this.pads)
        {
            const pw = pad.x2 - pad.x1;

            g.fillStyle(0x38e8ff, 0.14 + pulse * 0.12);
            g.fillRoundedRect(pad.x1 - 4, pad.y - 6, pw + 8, 14, 6);

            g.fillLinearGradient(pad.x1, pad.y - 2, pad.x1, pad.y + 6, [ 0x7dd3fc, 0x0284c7 ]);
            g.fillRoundedRect(pad.x1, pad.y - 2, pw, 8, 3);

            g.fillStyle(0x38e8ff, 0.5 + pulse * 0.5);
            g.fillCircle(pad.x1 + 3, pad.y - 5, 3);
            g.fillCircle(pad.x2 - 3, pad.y - 5, 3);
        }

        //  Draw Lunar Module unless exploded
        if (this.state !== 'crashed')
        {
            this.drawLander(g, this.lander.x, this.lander.y, time);
        }

        //  Top HUD & footer bands + live fuel gauge bar
        hud.fillStyle(0x050914, 0.8);
        hud.fillRect(0, 0, 800, 44);
        hud.fillRect(0, 560, 800, 40);

        const fuelFrac = Phaser.Math.Clamp(this.fuel / 4000, 0, 1);
        hud.fillStyle(0x1e293b, 1);
        hud.fillRoundedRect(468, 33, 134, 6, 3);
        hud.fillLinearGradient(468, 33, 602, 33, [ 0xef4444, 0xfacc15, 0x38e8ff ]);
        hud.fillRoundedRect(468, 33, Math.max(4, 134 * fuelFrac), 6, 3);
    }

    drawLander (g, lx, ly, time)
    {
        //  Main engine thruster cone
        if (this.thrustMain && this.state === 'flying')
        {
            const flameLen = 22 + Math.sin(time * 0.08) * 9;

            g.fillStyle(0xff7b00, 0.85);
            g.fillTriangle(lx - 8, ly + 10, lx + 8, ly + 10, lx, ly + 10 + flameLen);
            g.fillStyle(0xfff3b0, 1);
            g.fillTriangle(lx - 4, ly + 10, lx + 4, ly + 10, lx, ly + 10 + flameLen * 0.65);
        }

        //  Lateral RCS jets
        if (this.thrustRight && this.state === 'flying')
        {
            g.fillStyle(0x38e8ff, 0.85);
            g.fillTriangle(lx - 11, ly - 6, lx - 11, ly - 1, lx - 24, ly - 3.5);
        }

        if (this.thrustLeft && this.state === 'flying')
        {
            g.fillStyle(0x38e8ff, 0.85);
            g.fillTriangle(lx + 11, ly - 6, lx + 11, ly - 1, lx + 24, ly - 3.5);
        }

        //  Landing struts and footpads
        g.lineStyle(2.5, 0xcbd5e1, 1);
        g.lineBetween(lx - 9, ly + 6, lx - 17, ly + 19);
        g.lineBetween(lx + 9, ly + 6, lx + 17, ly + 19);
        g.lineBetween(lx - 13, ly + 13, lx + 13, ly + 13);

        g.fillStyle(0xe2e8f0, 1);
        g.fillRoundedRect(lx - 21, ly + 17, 9, 3, 1.5);
        g.fillRoundedRect(lx + 12, ly + 17, 9, 3, 1.5);

        //  Engine bell
        g.fillStyle(0x475569, 1);
        g.fillTriangle(lx - 6, ly + 11, lx + 6, ly + 11, lx, ly + 4);

        //  Gold foil descent stage
        g.fillLinearGradient(lx - 12, ly, lx + 12, ly + 10, [ 0xffe066, 0xd97706 ]);
        g.fillRoundedRect(lx - 12, ly, 24, 10, 3);

        //  Silver ascent cabin + cyan cockpit viewport
        g.fillLinearGradient(lx - 10, ly - 15, lx + 10, ly, [ 0xf8fafc, 0x94a3b8 ]);
        g.fillRoundedRect(lx - 10, ly - 14, 20, 15, 5);

        g.fillStyle(0x0ea5e9, 1);
        g.fillRoundedRect(lx - 5, ly - 11, 10, 6, 3);
        g.fillStyle(0xe0f2fe, 0.8);
        g.fillCircle(lx - 2, ly - 9, 1.6);

        //  Comms dish antenna
        g.lineStyle(1.5, 0xf8fafc, 0.9);
        g.lineBetween(lx + 4, ly - 14, lx + 7, ly - 21);
        g.fillStyle(0xffe066, 1);
        g.fillCircle(lx + 7, ly - 21, 2.2);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#030712',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
