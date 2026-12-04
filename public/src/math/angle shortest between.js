class Example extends Phaser.Scene
{
    cx = 400;
    cy = 315;
    radius = 180;
    turretAngle = 0;
    targetAngle = 0;
    autoOrbit = true;
    gfx;
    readoutText;

    create ()
    {
        this.add.text(400, 18, 'Phaser.Math.Angle: ShortestBetween & RotateTo', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'Cyan pointer always turns along the shortest signed arc toward the golden target', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        this.gfx = this.add.graphics();

        this.readoutText = this.add.text(400, 534, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.text(400, 566, 'Move pointer around compass to aim  |  Click / R: resume auto-orbit', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            this.autoOrbit = false;
            this.targetAngle = Phaser.Math.Angle.Between(this.cx, this.cy, pointer.x, pointer.y);
        });

        this.input.on('pointerdown', () => { this.autoOrbit = true; });
        this.input.keyboard.on('keydown-R', () => { this.autoOrbit = true; });
    }

    update (time, delta)
    {
        if (this.autoOrbit)
        {
            const step = Math.floor(time / 1600);
            this.targetAngle = Phaser.Math.Angle.Wrap(step * 2.15 + Math.sin(time * 0.0008) * 0.5);
        }

        //  Smoothly rotate toward targetAngle along the shortest path.
        this.turretAngle = Phaser.Math.Angle.RotateTo(this.turretAngle, this.targetAngle, delta * 0.0028);

        const curDeg = Phaser.Math.RadToDeg(this.turretAngle);
        const tgtDeg = Phaser.Math.RadToDeg(this.targetAngle);
        const shortest = Phaser.Math.Angle.ShortestBetween(curDeg, tgtDeg);

        const g = this.gfx;
        g.clear();

        //  Compass dial & degree ticks.
        g.fillStyle(0x141c2c, 1);
        g.fillCircle(this.cx, this.cy, this.radius);
        g.lineStyle(2, 0x2f4160, 1);
        g.strokeCircle(this.cx, this.cy, this.radius);

        for (let d = 0; d < 360; d += 15)
        {
            const rad = Phaser.Math.DegToRad(d);
            const major = (d % 45) === 0;
            const inner = this.radius - (major ? 16 : 8);
            g.lineStyle(major ? 2 : 1, major ? 0x64748b : 0x334155, 1);
            g.lineBetween(
                this.cx + Math.cos(rad) * inner,
                this.cy + Math.sin(rad) * inner,
                this.cx + Math.cos(rad) * this.radius,
                this.cy + Math.sin(rad) * this.radius
            );
        }

        //  Shortest-arc wedge between turretAngle and targetAngle.
        const arcColor = shortest >= 0 ? 0x4ade80 : 0xf472b6;
        g.lineStyle(6, arcColor, 0.8);
        g.beginPath();
        g.arc(
            this.cx,
            this.cy,
            this.radius * 0.62,
            this.turretAngle,
            this.turretAngle + Phaser.Math.DegToRad(shortest),
            shortest < 0
        );
        g.strokePath();

        //  Golden target ray + beacon.
        const tx = this.cx + Math.cos(this.targetAngle) * (this.radius - 20);
        const ty = this.cy + Math.sin(this.targetAngle) * (this.radius - 20);
        g.lineStyle(2, 0xfbbf24, 0.55);
        g.lineBetween(this.cx, this.cy, tx, ty);
        g.fillStyle(0xfbbf24, 1);
        g.fillCircle(tx, ty, 9);

        //  Cyan turret needle.
        const nx = this.cx + Math.cos(this.turretAngle) * (this.radius - 24);
        const ny = this.cy + Math.sin(this.turretAngle) * (this.radius - 24);
        g.lineStyle(5, 0x38bdf8, 1);
        g.lineBetween(this.cx, this.cy, nx, ny);
        g.fillStyle(0x38bdf8, 1);
        g.fillCircle(this.cx, this.cy, 12);

        const dirLabel = Math.abs(shortest) < 0.5 ? 'LOCKED' : (shortest > 0 ? 'CW (+)' : 'CCW (-)');
        this.readoutText.setText(
            `Current: ${curDeg.toFixed(1)}°   |   Target: ${tgtDeg.toFixed(1)}°   |   ShortestBetween: ${shortest.toFixed(1)}° (${dirLabel})`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
