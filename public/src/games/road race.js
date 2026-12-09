//  ============================================================================
//  ROAD RACE
//  Reimagined in Phaser 4.3 SDF Graphics from the 1983 Atari 400/800 BASIC
//  listing "Race" by Paul Dunning, published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 29-32.
//
//  Paul Dunning's original used Player-Missile machine code and a clever
//  LOW / HIGH gear shift on the fire button: LOW cruises gently while HIGH
//  racks up 5x mileage as the three rival cars tear past at double speed!
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        this.roadTop = 128;
        this.roadBottom = 492;
        this.roadHeight = this.roadBottom - this.roadTop;
        this.laneCount = 4;
        this.laneHeight = this.roadHeight / this.laneCount;

        this.gfx = this.add.graphics().setDepth(2);
        this.hudGfx = this.add.graphics().setDepth(10);

        if (!this.textures.exists('raceSpark'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(4, 4, 4);
            tex.generateTexture('raceSpark', 8, 8);
            tex.destroy();
        }

        this.crashEmitter = this.add.particles(0, 0, 'raceSpark', {
            speed: { min: 90, max: 320 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.4, end: 0 },
            lifespan: 650,
            tint: [ 0xffe066, 0xff7b00, 0xff2a55, 0xffffff ],
            emitting: false
        }).setDepth(15);

        this.exhaustEmitter = this.add.particles(0, 0, 'raceSpark', {
            speedX: { min: -220, max: -120 },
            speedY: { min: -20, max: 20 },
            scale: { start: 0.7, end: 0 },
            alpha: { start: 0.85, end: 0 },
            lifespan: 220,
            tint: [ 0x38bdf8, 0xffe066, 0xff7b00 ],
            emitting: false
        }).setDepth(4);

        //  HUD text
        this.add.text(20, 14, 'ROAD RACE', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.modeBadge = this.add.text(146, 18, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#0f172a',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        this.milesText = this.add.text(320, 16, 'MILES: 0.00', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0).setDepth(12);

        this.gearText = this.add.text(568, 16, 'GEAR: LOW', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(0.5, 0).setDepth(12);

        this.bestText = this.add.text(784, 16, 'BEST: 0.00', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(1, 0).setDepth(12);

        this.bannerText = this.add.text(400, 270, '', {
            fontFamily: 'monospace',
            fontSize: '34px',
            fontStyle: 'bold',
            color: '#ff4d6d',
            stroke: '#0b1020',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.subBannerText = this.add.text(400, 326, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#0b1020',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.add.text(400, 574, 'ARROWS / WASD: Steer   |   SPACE / CLICK: Shift LOW / HIGH Gear   |   R: Restart', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(12);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE,SHIFT,R');

        this.keys.SPACE.on('down', () => this.onGearOrRestart());
        this.keys.SHIFT.on('down', () => this.onGearOrRestart());
        this.keys.R.on('down', () => this.resetRace(false));

        this.input.on('pointerdown', () => this.onGearOrRestart());

        this.bestMiles = 0;
        this.resetRace(true);
    }

    resetRace (isAutoDemo)
    {
        this.autoDemo = isAutoDemo;
        this.modeBadge.setVisible(isAutoDemo);
        this.crashed = false;
        this.miles = 0;
        this.gear = isAutoDemo ? 'HIGH' : 'LOW';
        this.scrollOffset = 0;
        this.speedLines = [];
        this.laneThreatTimer = 1.6;

        //  Player car
        this.player = {
            x: 190,
            y: this.roadTop + this.laneHeight * 1.5,
            w: 76,
            h: 36,
            tilt: 0
        };

        //  Three rival race cars in distinct lanes & colors (faithful to P0, P1, P2)
        const rivalColors = [ 0x3b82f6, 0x22c55e, 0xf59e0b ];

        this.rivals = [ 0, 1, 2 ].map((i) => ({
            lane: i,
            x: 470 + i * 190,
            y: this.roadTop + this.laneHeight * (i + 0.5) + (i === 1 ? this.laneHeight : 0),
            w: 74,
            h: 36,
            baseSpeed: Phaser.Math.FloatBetween(95, 165),
            color: rivalColors[i]
        }));

        //  Ensure rival cars start nicely staggered across lanes
        this.rivals[0].y = this.roadTop + this.laneHeight * 0.5;
        this.rivals[1].y = this.roadTop + this.laneHeight * 2.5;
        this.rivals[2].y = this.roadTop + this.laneHeight * 3.5;

        for (let i = 0; i < 14; i++)
        {
            this.speedLines.push({
                x: Phaser.Math.Between(0, 800),
                y: Phaser.Math.Between(this.roadTop + 12, this.roadBottom - 12),
                len: Phaser.Math.Between(24, 64)
            });
        }

        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
        this.updateGearHud();
    }

    onGearOrRestart ()
    {
        if (this.autoDemo)
        {
            this.resetRace(false);

            return;
        }

        if (this.crashed)
        {
            this.resetRace(false);

            return;
        }

        this.gear = (this.gear === 'LOW') ? 'HIGH' : 'LOW';
        this.updateGearHud();
    }

    updateGearHud ()
    {
        if (this.gear === 'HIGH')
        {
            this.gearText.setText('GEAR: HIGH (5x)').setColor('#ff7b00');
        }
        else
        {
            this.gearText.setText('GEAR: LOW  (1x)').setColor('#4ade80');
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        //  Exit auto-demo immediately when the player presses any steer key
        if (this.autoDemo && (
            this.cursors.up.isDown || this.cursors.down.isDown ||
            this.cursors.left.isDown || this.cursors.right.isDown ||
            this.keys.W.isDown || this.keys.A.isDown || this.keys.S.isDown || this.keys.D.isDown
        ))
        {
            this.resetRace(false);

            return;
        }

        if (!this.crashed)
        {
            const high = (this.gear === 'HIGH');
            const roadSpeed = high ? 620 : 250;

            this.scrollOffset = (this.scrollOffset + roadSpeed * dt) % 80;

            //  Mileage climbs 5x faster in HIGH gear (faithful to MI+0.05 vs MI+0.01)
            if (!this.autoDemo)
            {
                this.miles += (high ? 0.85 : 0.17) * dt;
                this.bestMiles = Math.max(this.bestMiles, this.miles);
            }
            else
            {
                this.miles += (high ? 0.85 : 0.17) * dt;
            }

            if (this.autoDemo)
            {
                this.updateAutoPilot(dt);
            }
            else
            {
                this.updatePlayerInput(dt);
            }

            //  Track how long since a rival was dispatched down the player's current lane
            this.laneThreatTimer -= dt;

            //  Update 3 rival cars streaming smoothly toward the player (much faster in HIGH gear!)
            for (const rival of this.rivals)
            {
                const speedMult = high ? 2.25 : 1.05;
                const baseFlow = high ? 165 : 95;
                rival.x -= (rival.baseSpeed * speedMult + baseFlow) * dt;

                if (rival.x < -76)
                {
                    rival.x = 876 + Phaser.Math.Between(0, 110);
                    rival.y = this.pickNextLaneY(rival);
                    rival.baseSpeed = Phaser.Math.FloatBetween(110, 190);
                }
            }

            //  Scroll speed streaks
            for (const line of this.speedLines)
            {
                line.x -= (high ? 940 : 320) * dt;

                if (line.x + line.len < 0)
                {
                    line.x = 820 + Phaser.Math.Between(0, 140);
                    line.y = Phaser.Math.Between(this.roadTop + 12, this.roadBottom - 12);
                }
            }

            //  Emit turbo sparks in HIGH gear
            if (high && Math.random() < 0.65)
            {
                this.exhaustEmitter.emitParticleAt(this.player.x - 40, this.player.y + Phaser.Math.Between(-5, 5), 1);
            }

            //  Check collision with road edge or rival cars
            this.checkCollisions();
        }

        this.milesText.setText(`MILES: ${this.miles.toFixed(2)}`);
        this.bestText.setText(`BEST: ${this.bestMiles.toFixed(2)}`);

        this.drawTrack(time);
    }

    getPlayerLaneIndex ()
    {
        return Phaser.Math.Clamp(Math.floor((this.player.y - this.roadTop) / this.laneHeight), 0, this.laneCount - 1);
    }

    pickNextLaneY (self)
    {
        const playerLane = this.getPlayerLaneIndex();
        const playerLaneY = this.roadTop + this.laneHeight * (playerLane + 0.5);

        //  Check if any rival is already ahead of the player in their current lane
        const playerLaneOccupiedAhead = this.rivals.some(
            (other) => other !== self && Math.abs(other.y - playerLaneY) < 28 && other.x > this.player.x + 20
        );

        //  Guarantee a car launches in the player's lane at least every ~2.2 seconds so camping never works!
        if (!playerLaneOccupiedAhead && this.laneThreatTimer <= 0)
        {
            this.laneThreatTimer = (this.gear === 'HIGH') ? 1.7 : 2.3;

            return playerLaneY;
        }

        //  Otherwise pick a non-crowded lane while ensuring at least one lane always remains passable
        const lanes = [ 0, 1, 2, 3 ];
        Phaser.Utils.Array.Shuffle(lanes);

        for (const lane of lanes)
        {
            const candidateY = this.roadTop + this.laneHeight * (lane + 0.5);
            const crowded = this.rivals.some((other) => other !== self && Math.abs(other.y - candidateY) < 28 && Math.abs(other.x - self.x) < 175);

            if (!crowded)
            {
                if (lane === playerLane)
                {
                    this.laneThreatTimer = (this.gear === 'HIGH') ? 1.7 : 2.3;
                }

                return candidateY;
            }
        }

        return this.roadTop + this.laneHeight * (Phaser.Math.Between(0, 3) + 0.5);
    }

    updatePlayerInput (dt)
    {
        let dx = 0;
        let dy = 0;

        if (this.cursors.left.isDown || this.keys.A.isDown)
        {
            dx = -1;
        }
        else if (this.cursors.right.isDown || this.keys.D.isDown)
        {
            dx = 1;
        }

        if (this.cursors.up.isDown || this.keys.W.isDown)
        {
            dy = -1;
        }
        else if (this.cursors.down.isDown || this.keys.S.isDown)
        {
            dy = 1;
        }

        const steerY = (this.gear === 'HIGH') ? 320 : 250;
        const steerX = 240;

        this.player.x = Phaser.Math.Clamp(this.player.x + dx * steerX * dt, 64, 720);
        this.player.y += dy * steerY * dt;
        this.player.tilt = Phaser.Math.Linear(this.player.tilt, dy * 0.14, 0.22);
    }

    updateAutoPilot (dt)
    {
        //  Choose the safest clear lane ahead of the player car
        const laneCenters = [ 0, 1, 2, 3 ].map((i) => this.roadTop + this.laneHeight * (i + 0.5));
        let bestLaneY = laneCenters[1];
        let bestScore = -9999;

        for (const ly of laneCenters)
        {
            let clearance = 600;

            for (const r of this.rivals)
            {
                if (Math.abs(r.y - ly) < 42)
                {
                    const dist = (r.x >= this.player.x - 60) ? (r.x - this.player.x) : 500;
                    clearance = Math.min(clearance, dist);
                }
            }

            const score = clearance - Math.abs(ly - this.player.y) * 0.18;

            if (score > bestScore)
            {
                bestScore = score;
                bestLaneY = ly;
            }
        }

        const diffY = bestLaneY - this.player.y;
        const vy = Phaser.Math.Clamp(diffY * 5, -280, 280);

        this.player.y = Phaser.Math.Clamp(this.player.y + vy * dt, this.roadTop + 26, this.roadBottom - 26);
        this.player.tilt = Phaser.Math.Linear(this.player.tilt, Phaser.Math.Clamp(vy / 1500, -0.14, 0.14), 0.2);
    }

    checkCollisions ()
    {
        const p = this.player;

        //  Off-track barrier collision (original line 160: CS <> 4)
        if (p.y - p.h * 0.48 < this.roadTop || p.y + p.h * 0.48 > this.roadBottom)
        {
            if (this.autoDemo)
            {
                p.y = Phaser.Math.Clamp(p.y, this.roadTop + 26, this.roadBottom - 26);
            }
            else
            {
                this.triggerCrash('BARRIER IMPACT!');
            }

            return;
        }

        //  Rival car collision (original line 150: CP <> 0)
        for (const r of this.rivals)
        {
            if (Math.abs(p.x - r.x) < (p.w + r.w) * 0.42 && Math.abs(p.y - r.y) < (p.h + r.h) * 0.42)
            {
                if (this.autoDemo)
                {
                    r.x = 890;
                }
                else
                {
                    this.triggerCrash('CRASHED!');
                }

                return;
            }
        }
    }

    triggerCrash (headline)
    {
        this.crashed = true;
        this.cameras.main.shake(260, 0.015);
        this.crashEmitter.explode(36, this.player.x, this.player.y);

        this.bannerText.setText(headline).setVisible(true);
        this.subBannerText.setText(`DISTANCE COVERED: ${this.miles.toFixed(2)} MILES\nPRESS SPACE OR CLICK TO RACE AGAIN`).setVisible(true);
    }

    drawTrack (time)
    {
        const g = this.gfx;
        const hud = this.hudGfx;

        g.clear();
        hud.clear();

        //  Lush emerald racing infield above and below the circuit
        g.fillLinearGradient(0, 48, 0, this.roadTop, [ 0x1e5c34, 0x2f8548 ]);
        g.fillRect(0, 48, 800, this.roadTop - 48);

        g.fillLinearGradient(0, this.roadBottom, 0, 560, [ 0x2f8548, 0x164225 ]);
        g.fillRect(0, this.roadBottom, 800, 560 - this.roadBottom);

        //  Scrolling roadside shrubs & distance posts
        for (let sx = -this.scrollOffset; sx < 840; sx += 80)
        {
            g.fillStyle(0x163d24, 0.65);
            g.fillCircle(sx + 20, 82, 14);
            g.fillCircle(sx + 60, 526, 15);
            g.fillStyle(0x3ca35b, 0.9);
            g.fillCircle(sx + 18, 80, 11);
            g.fillCircle(sx + 58, 524, 12);
        }

        //  Asphalt highway with rich vertical lighting sheen
        g.fillLinearGradient(0, this.roadTop, 0, this.roadBottom, [ 0x252c3b, 0x333c4f, 0x222836 ]);
        g.fillRect(0, this.roadTop, 800, this.roadHeight);

        //  Red & white FIA curbing along top and bottom boundaries
        const curbW = 40;

        for (let i = -1; i < 22; i++)
        {
            const cx = i * curbW - (this.scrollOffset % (curbW * 2));
            const isRed = (Math.abs(i) % 2 === 0);

            g.fillStyle(isRed ? 0xe63946 : 0xf8fafc, 1);
            g.fillRect(cx, this.roadTop - 10, curbW, 10);
            g.fillRect(cx, this.roadBottom, curbW, 10);
        }

        //  Dashed lane markings
        g.fillStyle(0xe2e8f0, 0.55);

        for (let lane = 1; lane < this.laneCount; lane++)
        {
            const ly = this.roadTop + lane * this.laneHeight;

            for (let sx = -this.scrollOffset; sx < 840; sx += 80)
            {
                g.fillRoundedRect(sx, ly - 2.5, 42, 5, 2.5);
            }
        }

        //  Subtle speed streaks in HIGH gear
        if (this.gear === 'HIGH')
        {
            g.lineStyle(1.5, 0x94a3b8, 0.28);

            for (const s of this.speedLines)
            {
                g.lineBetween(s.x, s.y, s.x + s.len, s.y);
            }
        }

        //  Draw rival cars
        for (const rival of this.rivals)
        {
            this.drawRaceCar(g, rival.x, rival.y, rival.color, 0, false, time);
        }

        //  Draw player car
        this.drawRaceCar(g, this.player.x, this.player.y, 0xe63946, this.player.tilt, this.gear === 'HIGH', time);

        //  HUD top/bottom bars + mini SDF RPM bar
        hud.fillStyle(0x0b1020, 0.85);
        hud.fillRect(0, 0, 800, 48);
        hud.fillRect(0, 558, 800, 42);

        const rpmFill = this.crashed ? 0 : (this.gear === 'HIGH' ? 0.9 + Math.sin(time * 0.03) * 0.08 : 0.42 + Math.sin(time * 0.015) * 0.05);
        hud.fillStyle(0x1e293b, 1);
        hud.fillRoundedRect(410, 19, 64, 12, 6);
        hud.fillLinearGradient(410, 19, 474, 19, [ 0x22c55e, 0xfacc15, 0xef4444 ]);
        hud.fillRoundedRect(410, 19, Math.max(6, 64 * rpmFill), 12, 6);
    }

    drawRaceCar (g, cx, cy, bodyColor, tilt, turbo, time)
    {
        g.save();
        g.translateCanvas(cx, cy);
        g.rotateCanvas(tilt);

        //  Soft ground shadow
        g.fillStyle(0x000000, 0.35);
        g.fillRoundedRect(-36, -15, 76, 36, 11);

        //  Turbo exhaust flame
        if (turbo && !this.crashed)
        {
            const fl = 14 + Math.sin(time * 0.06) * 5;
            g.fillStyle(0x38bdf8, 0.9);
            g.fillTriangle(-36, -7, -36, 7, -36 - fl, 0);
            g.fillStyle(0xffe066, 1);
            g.fillTriangle(-36, -4, -36, 4, -36 - fl * 0.65, 0);
        }

        //  Four wide rubber tires
        g.fillStyle(0x111827, 1);
        g.fillRoundedRect(-26, -20, 18, 7, 3);
        g.fillRoundedRect(-26, 13, 18, 7, 3);
        g.fillRoundedRect(12, -20, 18, 7, 3);
        g.fillRoundedRect(12, 13, 18, 7, 3);

        //  Aerodynamic main chassis
        g.fillStyle(bodyColor, 1);
        g.fillRoundedRect(-35, -15, 72, 30, 10);

        //  Rear spoiler wing
        g.fillStyle(0x0f172a, 0.85);
        g.fillRoundedRect(-37, -16, 9, 32, 3);

        //  Racing center stripe
        g.fillStyle(0xffffff, 0.9);
        g.fillRoundedRect(-26, -3, 60, 6, 3);

        //  Tinted teardrop cockpit canopy
        g.fillStyle(0x0f172a, 0.92);
        g.fillRoundedRect(-14, -9, 28, 18, 8);
        g.fillStyle(0x7dd3fc, 0.55);
        g.fillRoundedRect(-6, -6, 14, 12, 5);

        //  Glowing headlights
        g.fillStyle(0xfffbeb, 0.95);
        g.fillCircle(34, -9, 3.2);
        g.fillCircle(34, 9, 3.2);

        g.restore();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
