class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('shell', 'assets/sprites/shinyball.png');
        this.load.image('fort', 'assets/sprites/block.png');
        this.load.image('target', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');

        this.gravityY = 420;
        this.windX = 36;
        this.angleDeg = 56;
        this.power = 540;
        this.cannonPos = { x: 112, y: 458 };
        this.trail = [];
        this.activeShell = null;
        this.manualAim = false;

        this.terrainGfx = this.add.graphics();
        this.drawTerrain();

        this.arcGfx = this.add.graphics().setDepth(5);
        this.cannonGfx = this.add.graphics().setDepth(6);

        //  Right-side enemy fort & target
        this.add.image(676, 464, 'fort').setScale(0.55).setTint(0x64748b);
        this.target = this.physics.add.sprite(676, 422, 'target').setScale(1.9);
        this.target.body.setAllowGravity(false);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 80, max: 250 },
            scale: { start: 0.55, end: 0 },
            lifespan: 460,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        //  HUD
        this.add.text(400, 26, 'Ballistic Arcs', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.statsText = this.add.text(24, 62, '', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#0f172a', padding: { x: 10, y: 6 }
        }).setDepth(10);

        this.windText = this.add.text(400, 68, '', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#fef08a', backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
        }).setOrigin(0.5).setDepth(10);

        this.resultText = this.add.text(676, 360, '', {
            fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold',
            color: '#facc15', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 568, 'Up / Down angle, Left / Right power, Space or Click to fire over the hill (Gravity + Wind)', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#ffffff', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () => { this.manualAim = true; this.fireShell(); });

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.y < 520 && pointer.x > this.cannonPos.x + 15)
            {
                const rad = Phaser.Math.Angle.Between(this.cannonPos.x, this.cannonPos.y, pointer.x, pointer.y);
                this.angleDeg = Phaser.Math.Clamp(Math.round(-Phaser.Math.RadToDeg(rad)), 15, 80);
                const dist = Phaser.Math.Distance.Between(this.cannonPos.x, this.cannonPos.y, pointer.x, pointer.y);
                this.power = Phaser.Math.Clamp(Math.round(280 + dist * 0.9), 320, 740);
                this.manualAim = true;
            }
        });

        this.input.on('pointerdown', () =>
        {
            this.manualAim = true;
            this.fireShell();
        });

        //  Fire an initial calibrated arc and pre-step it near the apex over the central hill
        this.fireShell(true);

        this.time.addEvent({
            delay: 3000,
            loop: true,
            callback: () =>
            {
                if (!this.manualAim && !this.activeShell)
                {
                    this.windX = Phaser.Math.Between(-55, 55);
                    this.angleDeg = 55;
                    this.power = 545 - Math.round(this.windX * 0.65);
                    this.fireShell();
                }
            }
        });
    }

    drawTerrain ()
    {
        this.terrainGfx.clear();
        //  Hill contour with central ridge separating artillery and target
        this.terrainGfx.fillStyle(0x2d6a4f, 1);
        this.terrainGfx.beginPath();
        this.terrainGfx.moveTo(0, 600);
        for (let x = 0; x <= 800; x += 20)
        {
            this.terrainGfx.lineTo(x, this.getTerrainY(x));
        }
        this.terrainGfx.lineTo(800, 600);
        this.terrainGfx.closePath();
        this.terrainGfx.fillPath();

        this.terrainGfx.lineStyle(4, 0x52b788, 1);
        this.terrainGfx.beginPath();
        this.terrainGfx.moveTo(0, this.getTerrainY(0));
        for (let x = 20; x <= 800; x += 20)
        {
            this.terrainGfx.lineTo(x, this.getTerrainY(x));
        }
        this.terrainGfx.strokePath();
    }

    getTerrainY (x)
    {
        const hill = Math.exp(-Math.pow((x - 400) / 135, 2)) * 155;
        return 490 - hill;
    }

    fireShell (preStep)
    {
        if (this.activeShell)
        {
            this.activeShell.destroy();
            this.activeShell = null;
        }

        this.trail = [];
        this.resultText.setText('');

        const rad = Phaser.Math.DegToRad(-this.angleDeg);
        let sx = this.cannonPos.x + Math.cos(rad) * 34;
        let sy = this.cannonPos.y + Math.sin(rad) * 34;
        let vx = Math.cos(rad) * this.power;
        let vy = Math.sin(rad) * this.power;

        if (preStep)
        {
            const dt = 0.03;
            for (let i = 0; i < 24; i++)
            {
                this.trail.push({ x: sx, y: sy });
                vx += this.windX * dt;
                vy += this.gravityY * dt;
                sx += vx * dt;
                sy += vy * dt;
            }
        }

        const shell = this.physics.add.sprite(sx, sy, 'shell').setScale(0.65).setTint(0xfacc15).setDepth(7);
        shell.setVelocity(vx, vy);
        shell.setAcceleration(this.windX, this.gravityY);
        this.activeShell = shell;
        if (!preStep) this.sparks.explode(8, sx, sy);
    }

    update ()
    {
        if (this.cursors.up.isDown) { this.angleDeg = Math.min(82, this.angleDeg + 0.7); this.manualAim = true; }
        if (this.cursors.down.isDown) { this.angleDeg = Math.max(15, this.angleDeg - 0.7); this.manualAim = true; }
        if (this.cursors.right.isDown) { this.power = Math.min(760, this.power + 4); this.manualAim = true; }
        if (this.cursors.left.isDown) { this.power = Math.max(300, this.power - 4); this.manualAim = true; }

        const windDir = this.windX >= 0 ? '→' : '←';
        this.statsText.setText(`ANGLE: ${Math.round(this.angleDeg)}°   POWER: ${Math.round(this.power)}`);
        this.windText.setText(`WIND: ${windDir} ${Math.abs(this.windX)} px/s²`);

        //  Draw artillery tank chassis + rotating barrel
        const rad = Phaser.Math.DegToRad(-this.angleDeg);
        this.cannonGfx.clear();
        this.cannonGfx.lineStyle(10, 0x1e293b, 1);
        this.cannonGfx.lineBetween(
            this.cannonPos.x, this.cannonPos.y,
            this.cannonPos.x + Math.cos(rad) * 38, this.cannonPos.y + Math.sin(rad) * 38
        );
        this.cannonGfx.fillStyle(0x0284c7, 1);
        this.cannonGfx.fillRoundedRect(this.cannonPos.x - 24, this.cannonPos.y - 4, 48, 22, 6);
        this.cannonGfx.fillStyle(0x0f172a, 1);
        this.cannonGfx.fillRoundedRect(this.cannonPos.x - 28, this.cannonPos.y + 12, 56, 12, 5);

        //  Draw short aiming trajectory preview + actual shell flight arc
        this.arcGfx.clear();
        const vx = Math.cos(rad) * this.power;
        const vy = Math.sin(rad) * this.power;
        for (let step = 1; step <= 12; step++)
        {
            const t = step * 0.08;
            const px = this.cannonPos.x + Math.cos(rad) * 34 + vx * t + 0.5 * this.windX * t * t;
            const py = this.cannonPos.y + Math.sin(rad) * 34 + vy * t + 0.5 * this.gravityY * t * t;
            this.arcGfx.fillStyle(0xffffff, 0.7 - step * 0.045);
            this.arcGfx.fillCircle(px, py, 3);
        }

        if (this.activeShell)
        {
            const s = this.activeShell;
            this.trail.push({ x: s.x, y: s.y });
            if (this.trail.length > 90) this.trail.shift();

            for (let i = 0; i < this.trail.length; i += 2)
            {
                this.arcGfx.fillStyle(0xfef08a, 0.85);
                this.arcGfx.fillCircle(this.trail[i].x, this.trail[i].y, 3.2);
            }

            const hitTarget = Phaser.Math.Distance.Between(s.x, s.y, this.target.x, this.target.y) < 38;
            const hitGround = s.y >= this.getTerrainY(s.x) - 6;

            if (hitTarget || hitGround || s.x < -40 || s.x > 840)
            {
                this.sparks.explode(hitTarget ? 24 : 12, s.x, s.y);
                if (hitTarget)
                {
                    this.cameras.main.shake(150, 0.008);
                    this.resultText.setText('DIRECT HIT!');
                }
                s.destroy();
                this.activeShell = null;
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1e3a5f',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
