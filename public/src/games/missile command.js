//  Single-file Missile Command ("City Defense") showcase for Phaser 4.
//  Rendered entirely with Phaser.GameObjects.Graphics (zero sprite textures):
//  polygonal terrain, skyline cities, silo ammo pyramids, vector missile trails,
//  MIRV splitters, expanding chain-reaction shockwaves, and a live vector reticle.

class MissileCommand extends Phaser.Scene
{
    constructor ()
    {
        super('MissileCommand');

        this.bgGfx;
        this.gfx;

        this.cities = [];
        this.silos = [];
        this.enemyMissiles = [];
        this.interceptors = [];
        this.explosions = [];
        this.stars = [];

        this.scoreText;
        this.bestText;
        this.waveText;
        this.card;
        this.titleText;
        this.promptText;
        this.startKey;

        this.state = 'title';
        this.score = 0;
        this.bestScore = 0;
        this.wave = 1;
        this.missilesToSpawn = 0;
        this.nextSpawnAt = 0;
        this.pointerX = 400;
        this.pointerY = 260;
    }

    preload ()
    {
        this.load.bitmapFont('arcade', 'assets/fonts/bitmap/arcade.png', 'assets/fonts/bitmap/arcade.xml');
    }

    create ()
    {
        //  Static background layer: starfield and rolling vector hills
        this.bgGfx = this.add.graphics().setDepth(0);
        this.drawStaticBackground();

        //  Dynamic foreground layer redrawn every frame via clear()
        this.gfx = this.add.graphics().setDepth(5);

        //  Top HUD
        this.scoreText = this.add.bitmapText(20, 14, 'arcade', 'SCORE 0', 18).setDepth(15);
        this.waveText = this.add.bitmapText(400, 14, 'arcade', 'WAVE 1', 18)
            .setOrigin(0.5, 0)
            .setTint(0x55eeff)
            .setDepth(15);
        this.bestText = this.add.bitmapText(780, 14, 'arcade', 'BEST 0', 18)
            .setOrigin(1, 0)
            .setTint(0xffdd55)
            .setDepth(15);

        //  Title / Wave Summary / Game Over modal panel
        this.card = this.add.rectangle(400, 290, 560, 250, 0x090d20, 0.88)
            .setStrokeStyle(3, 0x55eeff)
            .setDepth(19);

        this.titleText = this.add.bitmapText(400, 214, 'arcade', 'CITY DEFENSE', 34)
            .setOrigin(0.5)
            .setTint(0x55eeff)
            .setDepth(20);

        this.promptText = this.add.bitmapText(
            400,
            312,
            'arcade',
            'CLICK ANYWHERE IN THE SKY TO LAUNCH\nINTERCEPTORS AND PROTECT YOUR 6 CITIES\n\nCLICK OR PRESS SPACE TO START',
            13
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(20);

        this.startKey = this.input.keyboard.addKey('SPACE');
        this.startKey.on('down', () =>
        {
            if (this.state === 'title' || this.state === 'gameover')
            {
                this.startGame();
            }
        });

        this.input.on('pointermove', (pointer) =>
        {
            this.pointerX = pointer.x;
            this.pointerY = Math.min(pointer.y, 505);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (this.state === 'title' || this.state === 'gameover')
            {
                this.startGame();
                return;
            }

            if (this.state === 'playing')
            {
                this.launchInterceptor(pointer.x, Math.min(pointer.y, 505));
            }
        });

        //  Initialize cities and silos so the skyline renders behind the title card
        this.initDefenses();
    }

    drawStaticBackground ()
    {
        this.bgGfx.clear();

        //  Twinkling night sky stars
        for (let i = 0; i < 85; i++)
        {
            const sx = Phaser.Math.Between(0, 800);
            const sy = Phaser.Math.Between(40, 490);
            const alpha = Phaser.Math.FloatBetween(0.2, 0.8);
            this.bgGfx.fillStyle(0xcceeff, alpha);
            this.bgGfx.fillRect(sx, sy, 2, 2);
        }

        //  Distant dark indigo mountain ridge silhouette
        this.bgGfx.fillStyle(0x111833, 1);
        this.bgGfx.beginPath();
        this.bgGfx.moveTo(0, 560);
        this.bgGfx.lineTo(110, 470);
        this.bgGfx.lineTo(220, 520);
        this.bgGfx.lineTo(340, 455);
        this.bgGfx.lineTo(470, 515);
        this.bgGfx.lineTo(610, 462);
        this.bgGfx.lineTo(720, 505);
        this.bgGfx.lineTo(800, 478);
        this.bgGfx.lineTo(800, 600);
        this.bgGfx.lineTo(0, 600);
        this.bgGfx.closePath();
        this.bgGfx.fillPath();

        //  Foreground polygonal canyon floor with three raised missile silo mesas
        this.bgGfx.fillStyle(0x6e361c, 1);
        this.bgGfx.beginPath();
        this.bgGfx.moveTo(0, 540);
        this.bgGfx.lineTo(44, 522);
        this.bgGfx.lineTo(104, 522);
        this.bgGfx.lineTo(130, 548);
        this.bgGfx.lineTo(352, 548);
        this.bgGfx.lineTo(372, 522);
        this.bgGfx.lineTo(428, 522);
        this.bgGfx.lineTo(448, 548);
        this.bgGfx.lineTo(670, 548);
        this.bgGfx.lineTo(696, 522);
        this.bgGfx.lineTo(756, 522);
        this.bgGfx.lineTo(800, 540);
        this.bgGfx.lineTo(800, 600);
        this.bgGfx.lineTo(0, 600);
        this.bgGfx.closePath();
        this.bgGfx.fillPath();

        //  Crisp neon horizon outline along the canyon ridge
        this.bgGfx.lineStyle(2, 0xd97b3e, 0.9);
        this.bgGfx.strokePath();
    }

    initDefenses ()
    {
        const cityXs = [ 168, 236, 304, 496, 564, 632 ];
        this.cities = cityXs.map((x) => ({ x, y: 548, alive: true }));

        const siloXs = [ 74, 400, 726 ];
        this.silos = siloXs.map((x) => ({ x, y: 522, alive: true, ammo: 10 }));
    }

    startGame ()
    {
        this.score = 0;
        this.wave = 1;
        this.enemyMissiles = [];
        this.interceptors = [];
        this.explosions = [];

        this.initDefenses();
        this.scoreText.setText('SCORE 0');
        this.card.setVisible(false);
        this.titleText.setVisible(false);
        this.promptText.setVisible(false);

        this.startWave(1);
    }

    startWave (waveNum)
    {
        this.wave = waveNum;
        this.state = 'playing';
        this.enemyMissiles = [];
        this.interceptors = [];
        this.explosions = [];

        this.waveText.setText('WAVE ' + this.wave);

        //  Restore all missile silos and replenish 10 interceptors per silo
        for (const silo of this.silos)
        {
            silo.alive = true;
            silo.ammo = 10;
        }

        //  Rebuild one fallen city every 3 waves as a survival reward
        if (this.wave > 1 && this.wave % 3 === 1)
        {
            const fallen = this.cities.find((c) => !c.alive);
            if (fallen)
            {
                fallen.alive = true;
            }
        }

        this.missilesToSpawn = 8 + (this.wave * 3);
        this.nextSpawnAt = this.time.now + 500;
    }

    spawnEnemyMissile (fromX, fromY, canSplit)
    {
        //  Target any living city or silo so missiles always pose a real threat
        const targets = [
            ...this.cities.filter((c) => c.alive),
            ...this.silos.filter((s) => s.alive)
        ];

        if (targets.length === 0)
        {
            return;
        }

        const target = Phaser.Utils.Array.GetRandom(targets);
        const startX = fromX !== undefined ? fromX : Phaser.Math.Between(30, 770);
        const startY = fromY !== undefined ? fromY : 42;

        const angle = Phaser.Math.Angle.Between(startX, startY, target.x, target.y);
        const speed = Math.min(185, 58 + (this.wave * 11) + Phaser.Math.Between(0, 22));

        this.enemyMissiles.push({
            startX,
            startY,
            x: startX,
            y: startY,
            targetX: target.x,
            targetY: target.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            canSplit: canSplit && this.wave >= 2,
            splitY: Phaser.Math.Between(160, 270),
            alive: true
        });
    }

    launchInterceptor (targetX, targetY)
    {
        //  Pick the closest surviving silo that still has ammo
        let bestSilo = null;
        let bestDist = Infinity;

        for (const silo of this.silos)
        {
            if (!silo.alive || silo.ammo <= 0)
            {
                continue;
            }

            const dist = Math.abs(silo.x - targetX);

            if (dist < bestDist)
            {
                bestDist = dist;
                bestSilo = silo;
            }
        }

        if (!bestSilo)
        {
            return;
        }

        bestSilo.ammo--;

        const startX = bestSilo.x;
        const startY = bestSilo.y - 6;
        const angle = Phaser.Math.Angle.Between(startX, startY, targetX, targetY);
        const speed = 520;

        this.interceptors.push({
            startX,
            startY,
            x: startX,
            y: startY,
            targetX,
            targetY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alive: true
        });
    }

    spawnExplosion (x, y, maxRadius = 54, isEnemy = false)
    {
        this.explosions.push({
            x,
            y,
            radius: 4,
            maxRadius,
            phase: 'expand',
            holdMs: 0,
            isEnemy,
            alive: true
        });
    }

    handleGroundImpact (x, y)
    {
        this.spawnExplosion(x, y, 42, true);
        this.cameras.main.shake(160, 0.008);

        for (const city of this.cities)
        {
            if (city.alive && Math.abs(city.x - x) < 28)
            {
                city.alive = false;
            }
        }

        for (const silo of this.silos)
        {
            if (silo.alive && Math.abs(silo.x - x) < 26)
            {
                silo.alive = false;
                silo.ammo = 0;
            }
        }

        if (this.cities.every((c) => !c.alive))
        {
            this.triggerGameOver();
        }
    }

    handleWaveComplete ()
    {
        this.state = 'waveclear';

        const survivingCities = this.cities.filter((c) => c.alive).length;
        const remainingAmmo = this.silos.reduce((sum, s) => sum + (s.alive ? s.ammo : 0), 0);
        const cityBonus = survivingCities * 100;
        const ammoBonus = remainingAmmo * 10;

        this.addScore(cityBonus + ammoBonus);

        this.card.setVisible(true);
        this.titleText.setText('WAVE ' + this.wave + ' CLEAR').setTint(0x66ff99).setVisible(true);
        this.promptText.setText(
            'CITIES SAVED ' + survivingCities + '  +' + cityBonus +
            '\nAMMO LEFT    ' + remainingAmmo + '  +' + ammoBonus
        ).setVisible(true);

        this.time.delayedCall(2200, () =>
        {
            if (this.state !== 'waveclear')
            {
                return;
            }

            this.card.setVisible(false);
            this.titleText.setVisible(false);
            this.promptText.setVisible(false);
            this.startWave(this.wave + 1);
        });
    }

    triggerGameOver ()
    {
        this.state = 'gameover';

        this.card.setVisible(true);
        this.titleText.setText('GAME OVER').setTint(0xff4455).setVisible(true);
        this.promptText.setText(
            'ALL CITIES LOST\n\nFINAL SCORE ' + this.score +
            '\nBEST SCORE  ' + this.bestScore +
            '\n\nCLICK OR PRESS SPACE'
        ).setVisible(true);
    }

    addScore (points)
    {
        this.score += points;
        this.scoreText.setText('SCORE ' + this.score);

        if (this.score > this.bestScore)
        {
            this.bestScore = this.score;
            this.bestText.setText('BEST ' + this.bestScore);
        }
    }

    drawScene ()
    {
        this.gfx.clear();

        //  1. Draw skyline cities (cyan glowing towers) or rubble craters
        for (const city of this.cities)
        {
            if (city.alive)
            {
                const cx = city.x;
                const cy = city.y;
                this.gfx.fillStyle(0x33bbff, 1);
                this.gfx.fillRect(cx - 20, cy - 16, 10, 16);
                this.gfx.fillRect(cx - 8, cy - 26, 12, 26);
                this.gfx.fillRect(cx + 6, cy - 20, 12, 20);
                this.gfx.fillRect(cx - 24, cy - 4, 48, 4);

                //  Lit city windows
                this.gfx.fillStyle(0xffee77, 1);
                this.gfx.fillRect(cx - 17, cy - 12, 3, 3);
                this.gfx.fillRect(cx - 5, cy - 22, 3, 3);
                this.gfx.fillRect(cx - 5, cy - 15, 3, 3);
                this.gfx.fillRect(cx + 10, cy - 16, 3, 3);
            }
            else
            {
                this.gfx.fillStyle(0x2a1815, 1);
                this.gfx.fillEllipse(city.x, city.y, 40, 10);
            }
        }

        //  2. Draw 3 missile silos and triangular ammo pyramids beneath each bunker
        for (const silo of this.silos)
        {
            if (silo.alive)
            {
                this.gfx.fillStyle(0x88ccff, 1);
                this.gfx.fillTriangle(silo.x - 16, silo.y, silo.x, silo.y - 16, silo.x + 16, silo.y);

                //  Draw remaining missiles in a 1-2-3-4 triangle rack inside the mesa
                const rows = [ 1, 2, 3, 4 ];
                let drawn = 0;
                this.gfx.fillStyle(0xffdd55, 1);

                for (let r = 0; r < rows.length; r++)
                {
                    const count = rows[r];
                    const rowY = silo.y + 12 + (r * 10);
                    const startX = silo.x - ((count - 1) * 6);

                    for (let c = 0; c < count; c++)
                    {
                        if (drawn < silo.ammo)
                        {
                            const mx = startX + (c * 12);
                            this.gfx.fillRect(mx - 2, rowY, 4, 7);
                            drawn++;
                        }
                    }
                }
            }
            else
            {
                this.gfx.fillStyle(0x3a1c15, 1);
                this.gfx.fillEllipse(silo.x, silo.y + 2, 34, 10);
            }
        }

        //  3. Draw incoming enemy ballistic missile trails and bright warhead tips
        for (const m of this.enemyMissiles)
        {
            this.gfx.lineStyle(2, 0xff4433, 0.85);
            this.gfx.lineBetween(m.startX, m.startY, m.x, m.y);
            this.gfx.fillStyle(0xffffaa, 1);
            this.gfx.fillCircle(m.x, m.y, 3);
        }

        //  4. Draw player interceptor trails and target crosshair X markers
        for (const p of this.interceptors)
        {
            this.gfx.lineStyle(2, 0x55eeff, 0.9);
            this.gfx.lineBetween(p.startX, p.startY, p.x, p.y);
            this.gfx.fillStyle(0xffffff, 1);
            this.gfx.fillCircle(p.x, p.y, 2.5);

            //  Target detonation X
            this.gfx.lineStyle(1.5, 0x55eeff, 0.8);
            this.gfx.lineBetween(p.targetX - 5, p.targetY - 5, p.targetX + 5, p.targetY + 5);
            this.gfx.lineBetween(p.targetX + 5, p.targetY - 5, p.targetX - 5, p.targetY + 5);
        }

        //  5. Draw layered glowing plasma shockwaves
        for (const e of this.explosions)
        {
            const outerColor = e.isEnemy ? 0xff3322 : 0xff8822;
            const midColor = e.isEnemy ? 0xff7744 : 0xffdd44;

            this.gfx.fillStyle(outerColor, 0.45);
            this.gfx.fillCircle(e.x, e.y, e.radius);

            this.gfx.fillStyle(midColor, 0.72);
            this.gfx.fillCircle(e.x, e.y, e.radius * 0.7);

            this.gfx.fillStyle(0xffffff, 0.92);
            this.gfx.fillCircle(e.x, e.y, e.radius * 0.38);
        }

        //  6. Draw live vector aiming reticle during active play
        if (this.state === 'playing')
        {
            const rx = this.pointerX;
            const ry = this.pointerY;

            this.gfx.lineStyle(1.5, 0x66ffaa, 0.9);
            this.gfx.strokeCircle(rx, ry, 10);
            this.gfx.lineBetween(rx - 16, ry, rx - 5, ry);
            this.gfx.lineBetween(rx + 5, ry, rx + 16, ry);
            this.gfx.lineBetween(rx, ry - 16, rx, ry - 5);
            this.gfx.lineBetween(rx, ry + 5, rx, ry + 16);
        }
    }

    update (time, delta)
    {
        if (this.state === 'title' || this.state === 'gameover')
        {
            this.drawScene();
            return;
        }

        const dt = Math.min(delta, 40) / 1000;

        //  Spawn incoming enemy salvos
        if (this.state === 'playing' && this.missilesToSpawn > 0 && time >= this.nextSpawnAt)
        {
            const salvo = Math.min(this.missilesToSpawn, Phaser.Math.Between(1, 2));

            for (let i = 0; i < salvo; i++)
            {
                this.spawnEnemyMissile(undefined, undefined, Math.random() < 0.28);
                this.missilesToSpawn--;
            }

            const delay = Math.max(650, 1750 - (this.wave * 130));
            this.nextSpawnAt = time + Phaser.Math.Between(delay - 220, delay + 220);
        }

        //  Advance player interceptors and detonate on reaching their target crosshair
        for (const p of this.interceptors)
        {
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            if (Phaser.Math.Distance.Between(p.x, p.y, p.targetX, p.targetY) <= 10 || p.y <= p.targetY)
            {
                p.alive = false;
                this.spawnExplosion(p.targetX, p.targetY, 56, false);
            }
        }
        this.interceptors = this.interceptors.filter((p) => p.alive);

        //  Expand, hold, and contract shockwave blast circles
        for (const e of this.explosions)
        {
            if (e.phase === 'expand')
            {
                e.radius += 130 * dt;

                if (e.radius >= e.maxRadius)
                {
                    e.radius = e.maxRadius;
                    e.phase = 'hold';
                }
            }
            else if (e.phase === 'hold')
            {
                e.holdMs += delta;

                if (e.holdMs >= 160)
                {
                    e.phase = 'shrink';
                }
            }
            else
            {
                e.radius -= 95 * dt;

                if (e.radius <= 2)
                {
                    e.alive = false;
                }
            }
        }
        this.explosions = this.explosions.filter((e) => e.alive);

        //  Advance enemy missiles, check MIRV splits, blast interceptions, and ground impacts
        const spawnedSplits = [];

        for (const m of this.enemyMissiles)
        {
            m.x += m.vx * dt;
            m.y += m.vy * dt;

            //  MIRV mid-air split into two diverging warheads
            if (m.canSplit && m.y >= m.splitY)
            {
                m.canSplit = false;
                spawnedSplits.push({ x: m.x, y: m.y });
            }

            //  Check if any active shockwave intercepts this enemy missile (chain reaction!)
            for (const e of this.explosions)
            {
                if (!e.isEnemy && Phaser.Math.Distance.Between(m.x, m.y, e.x, e.y) <= e.radius + 4)
                {
                    m.alive = false;
                    this.addScore(25);
                    this.spawnExplosion(m.x, m.y, 44, false);
                    break;
                }
            }

            if (m.alive && m.y >= m.targetY)
            {
                m.alive = false;
                this.handleGroundImpact(m.x, m.y);
            }
        }

        this.enemyMissiles = this.enemyMissiles.filter((m) => m.alive);

        for (const sp of spawnedSplits)
        {
            this.spawnEnemyMissile(sp.x, sp.y, false);
        }

        //  Complete wave once all enemy missiles and blasts have cleared
        if (this.state === 'playing' &&
            this.missilesToSpawn <= 0 &&
            this.enemyMissiles.length === 0 &&
            this.explosions.length === 0)
        {
            this.handleWaveComplete();
        }

        this.drawScene();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050712',
    parent: 'phaser-example',
    scene: [ MissileCommand ]
};

const game = new Phaser.Game(config);
