class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sunset', 'assets/skies/sunset.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('carY', 'assets/sprites/car-yellow.png');
        this.load.image('carR', 'assets/sprites/car-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sunset');
        this.mountains = this.add.tileSprite(400, 215, 800, 200, 'mountains').setAlpha(0.75);

        //  Two-lane asphalt highway
        this.add.rectangle(400, 400, 800, 224, 0x1e2433);
        this.add.rectangle(400, 290, 800, 6, 0x94a3b8);
        this.add.rectangle(400, 510, 800, 6, 0x94a3b8);

        this.dashes = [];
        for (let i = 0; i < 11; i++)
        {
            this.dashes.push(this.add.rectangle(i * 86, 400, 44, 5, 0xf8fafc, 0.7));
        }

        //  Title
        this.add.text(400, 26, 'Rubber-Banding', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Control & Telemetry HUD
        this.add.rectangle(400, 92, 740, 74, 0x0f172a, 0.9).setStrokeStyle(2, 0x38bdf8);

        this.enabled = true;
        this.toggleBg = this.add.rectangle(136, 92, 182, 42, 0x15803d)
            .setStrokeStyle(2, 0x4ade80)
            .setInteractive({ useHandCursor: true });
        this.toggleTxt = this.add.text(136, 92, 'BANDING: ON', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.toggleBg.on('pointerdown', () =>
        {
            this.enabled = !this.enabled;
            this.toggleBg.setFillStyle(this.enabled ? 0x15803d : 0x991b1b)
                .setStrokeStyle(2, this.enabled ? 0x4ade80 : 0xf87171);
            this.toggleTxt.setText(this.enabled ? 'BANDING: ON' : 'BANDING: OFF');
        });

        this.gapHud = this.add.text(422, 79, 'GAP: 220m', { font: 'bold 20px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.forceHud = this.add.text(422, 108, '1ST DRAG: -14%  |  2ND BOOST: +28%', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        const pushBtn = this.add.rectangle(686, 92, 138, 42, 0x1d4ed8)
            .setStrokeStyle(2, 0x60a5fa)
            .setInteractive({ useHandCursor: true });
        this.add.text(686, 92, 'SHOVE 1ST ▸', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        pushBtn.on('pointerdown', () =>
        {
            this.leadX = Math.min(685, this.leadX + 120);
        });

        //  Elastic band graphics layer
        this.elasticGfx = this.add.graphics();

        //  Two rival sports cars
        this.leadX = 560;
        this.chaseX = 240;
        this.leadCar = this.add.image(this.leadX, 344, 'carY').setScale(0.76);
        this.chaseCar = this.add.image(this.chaseX, 456, 'carR').setScale(0.74).setAngle(90);

        //  Status badges attached near cars
        this.leadBadge = this.add.text(this.leadX, 304, '1ST  « DRAG -16%', {
            font: 'bold 13px Arial',
            fill: '#fca5a5',
            backgroundColor: '#450a0a',
            padding: { x: 6, y: 2 }
        }).setOrigin(0.5);

        this.chaseBadge = this.add.text(this.chaseX, 496, '2ND  » BOOST +30%', {
            font: 'bold 13px Arial',
            fill: '#86efac',
            backgroundColor: '#052e16',
            padding: { x: 6, y: 2 }
        }).setOrigin(0.5);

        this.bandLabel = this.add.text(400, 400, 'ELASTIC TENSION', {
            font: 'bold 12px Arial',
            fill: '#fde047',
            backgroundColor: '#0f172a',
            padding: { x: 6, y: 2 }
        }).setOrigin(0.5);

        this.boostFlares = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            speedX: { min: -220, max: -120 },
            speedY: { min: -20, max: 20 },
            lifespan: 300,
            scale: { start: 0.34, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Toggle Rubber-Banding ON / OFF  |  Hold SPACE to Push Leader Ahead & Watch Chaser Catch Up', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.cycleTime = 0;
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.cycleTime += dt;

        //  Scroll highway scenery
        this.mountains.tilePositionX += 54 * dt;
        for (const d of this.dashes)
        {
            d.x -= 360 * dt;
            if (d.x < -44)
            {
                d.x += 946;
            }
        }

        //  Leader naturally drives slightly faster unless rubber-banding pulls it back
        const manualPush = this.cursors.space.isDown || this.cursors.right.isDown;
        let leadVel = manualPush ? 125 : 22 + Math.sin(this.cycleTime * 1.4) * 18;
        let chaseVel = 10;

        const gap = this.leadX - this.chaseX;
        let dragPct = 0;
        let boostPct = 0;

        if (this.enabled && Math.abs(gap) > 45)
        {
            const pull = Phaser.Math.Clamp((Math.abs(gap) - 45) / 260, 0, 1);
            dragPct = Math.round(pull * 22);
            boostPct = Math.round(pull * 40);

            if (gap > 0)
            {
                leadVel -= pull * 48;
                chaseVel += pull * 82;
            }
            else
            {
                chaseVel -= pull * 48;
                leadVel += pull * 82;
            }
        }
        else if (!this.enabled)
        {
            leadVel += 48;
            chaseVel -= 22;
        }

        this.leadX = Phaser.Math.Clamp(this.leadX + leadVel * dt, 110, 695);
        this.chaseX = Phaser.Math.Clamp(this.chaseX + chaseVel * dt, 110, 695);

        //  Keep the pack centered gently on camera when rubber-banding is ON
        if (this.enabled)
        {
            const mid = (this.leadX + this.chaseX) * 0.5;
            const shift = (400 - mid) * dt * 0.9;
            this.leadX += shift;
            this.chaseX += shift;
        }
        else if (this.leadX >= 690 && this.chaseX <= 115)
        {
            //  Gentle reset in OFF mode if gap hits max screen edges during demo
            this.leadX = 480;
            this.chaseX = 320;
        }

        this.leadCar.x = this.leadX;
        this.chaseCar.x = this.chaseX;

        //  Draw dashed elastic rubber-band line between cars
        this.elasticGfx.clear();
        const absGap = Math.abs(this.leadX - this.chaseX);
        const stretched = this.enabled && absGap > 60;
        const bandColor = stretched ? 0xfde047 : 0x64748b;

        const segments = 14;
        for (let i = 0; i < segments; i += 2)
        {
            const t1 = i / segments;
            const t2 = (i + 1) / segments;
            const x1 = Phaser.Math.Linear(this.chaseX, this.leadX, t1);
            const y1 = Phaser.Math.Linear(456, 344, t1);
            const x2 = Phaser.Math.Linear(this.chaseX, this.leadX, t2);
            const y2 = Phaser.Math.Linear(456, 344, t2);
            this.elasticGfx.lineStyle(stretched ? 4 : 2, bandColor, stretched ? 0.9 : 0.45);
            this.elasticGfx.lineBetween(x1, y1, x2, y2);
        }

        const midX = (this.leadX + this.chaseX) * 0.5;
        this.bandLabel.setPosition(midX, 400).setText(stretched ? `ELASTIC PULL  (${Math.round(absGap)}m)` : `GAP  ${Math.round(absGap)}m`);

        //  Update car badges & exhaust boost particles
        const leadInFront = this.leadX >= this.chaseX;
        this.leadBadge.setPosition(this.leadX, 304)
            .setText(stretched && leadInFront ? `1ST  « DRAG -${dragPct}%` : (leadInFront ? '1ST  LEADER' : `2ND  » BOOST +${boostPct}%`))
            .setColor(stretched && leadInFront ? '#fca5a5' : '#86efac');

        this.chaseBadge.setPosition(this.chaseX, 496)
            .setText(stretched && leadInFront ? `2ND  » BOOST +${boostPct}%` : (leadInFront ? '2ND  CHASER' : `1ST  « DRAG -${dragPct}%`))
            .setColor(stretched && leadInFront ? '#86efac' : '#fde047');

        if (stretched && Math.random() < 0.7)
        {
            const trailing = leadInFront ? this.chaseCar : this.leadCar;
            this.boostFlares.emitParticleAt(trailing.x - 54, trailing.y, 1);
        }

        this.gapHud.setText(`GAP: ${Math.round(absGap)}m`);
        this.forceHud.setText(this.enabled
            ? `1ST DRAG: -${dragPct}%  |  2ND BOOST: +${boostPct}%`
            : 'OFF — LEADER PULLS AWAY FREELY');
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
