class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grass', 'assets/skies/grass.jpg');
        this.load.image('car', 'assets/sprites/car-yellow.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.worldW = 2400;
        this.worldH = 520;
        this.worldObjs = [];
        this.uiObjs = [];

        const addWorld = (obj) =>
        {
            this.worldObjs.push(obj);
            return obj;
        };
        const addUI = (obj) =>
        {
            this.uiObjs.push(obj);
            return obj;
        };

        //  Shared World: Lush grass infield + multi-lane highway
        addWorld(this.add.tileSprite(this.worldW / 2, this.worldH / 2, this.worldW, this.worldH, 'grass').setTint(0x65a30d));
        addWorld(this.add.rectangle(this.worldW / 2, 260, this.worldW, 240, 0x1e293b));
        addWorld(this.add.rectangle(this.worldW / 2, 142, this.worldW, 8, 0xe2e8f0));
        addWorld(this.add.rectangle(this.worldW / 2, 378, this.worldW, 8, 0xe2e8f0));

        //  Dashed lane dividers & sector markers across the 2400px shared world
        const g = addWorld(this.add.graphics());
        g.fillStyle(0xfacc15, 0.85);
        for (let x = 40; x < this.worldW; x += 90)
        {
            g.fillRect(x, 256, 44, 8);
        }
        //  Checkered finish gates at x = 200 and x = 2200
        for (const gx of [ 200, 1200, 2200 ])
        {
            for (let r = 0; r < 10; r++)
            {
                for (let c = 0; c < 2; c++)
                {
                    g.fillStyle((r + c) % 2 === 0 ? 0xffffff : 0x0f172a, 1);
                    g.fillRect(gx + c * 12, 146 + r * 23, 12, 23);
                }
            }
            addWorld(this.add.text(gx + 12, 114, gx === 1200 ? 'CHECKPOINT' : 'SECTOR GATE', {
                font: 'bold 14px Arial',
                fill: '#fde047',
                backgroundColor: '#0f172a',
                padding: { x: 6, y: 2 }
            }).setOrigin(0.5));
        }

        //  Roadside crates & collectible diamonds so both cameras show distinct landmarks
        for (let x = 160; x < this.worldW; x += 260)
        {
            addWorld(this.add.image(x, 76, 'crate').setScale(0.75));
            addWorld(this.add.image(x + 120, 442, 'crate').setScale(0.75));
            addWorld(this.add.image(x + 80, x % 520 === 0 ? 205 : 315, 'diamond').setScale(1.1));
        }
        addWorld(this.add.image(960, 260, 'star').setScale(0.55));
        addWorld(this.add.image(1760, 260, 'star').setScale(0.55));

        //  Two Players in the SAME shared world at different positions
        this.p1 = addWorld(this.add.image(380, 206, 'car').setScale(0.62));
        this.p1Tag = addWorld(this.add.text(380, 166, 'P1', {
            font: 'bold 14px Arial',
            fill: '#fde047',
            backgroundColor: '#0f172a',
            padding: { x: 6, y: 2 }
        }).setOrigin(0.5));

        this.p2 = addWorld(this.add.image(1340, 314, 'car').setScale(0.62).setTint(0x38bdf8));
        this.p2Tag = addWorld(this.add.text(1340, 274, 'P2', {
            font: 'bold 14px Arial',
            fill: '#4ade80',
            backgroundColor: '#0f172a',
            padding: { x: 6, y: 2 }
        }).setOrigin(0.5));

        //  Phaser Multi-Camera Split Screen: Cam 1 (Top) + Cam 2 (Bottom) + UI Cam
        this.cam1 = this.cameras.main;
        this.cam1.setViewport(0, 56, 800, 240);
        this.cam1.setBounds(0, 0, this.worldW, this.worldH);
        this.cam1.startFollow(this.p1, true, 0.14, 0.14);

        this.cam2 = this.cameras.add(0, 304, 800, 240);
        this.cam2.setBounds(0, 0, this.worldW, this.worldH);
        this.cam2.startFollow(this.p2, true, 0.14, 0.14);

        this.uiCam = this.cameras.add(0, 0, 800, 600);

        //  Overlay Chrome (rendered ONLY by uiCam)
        addUI(this.add.rectangle(400, 28, 800, 56, 0x0b1120));
        addUI(this.add.text(400, 28, 'Split Screen', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5));

        //  Crisp horizontal split divider between Camera 1 and Camera 2
        addUI(this.add.rectangle(400, 300, 800, 8, 0x0b1120));
        addUI(this.add.rectangle(400, 300, 800, 2, 0xe2e8f0));

        //  Viewport badges & live world-X readouts
        addUI(this.add.rectangle(108, 78, 192, 28, 0x0f172a, 0.9).setStrokeStyle(2, 0xfbbf24));
        this.p1Hud = addUI(this.add.text(108, 78, 'P1 CAMERA  |  X: 0380', { font: 'bold 12px Arial', fill: '#fde047' }).setOrigin(0.5));

        addUI(this.add.rectangle(108, 326, 192, 28, 0x0f172a, 0.9).setStrokeStyle(2, 0x4ade80));
        this.p2Hud = addUI(this.add.text(108, 326, 'P2 CAMERA  |  X: 1340', { font: 'bold 12px Arial', fill: '#4ade80' }).setOrigin(0.5));

        addUI(this.add.rectangle(400, 572, 800, 56, 0x0b1120));
        addUI(this.add.rectangle(400, 572, 760, 34, 0x0f172a, 0.92).setStrokeStyle(1, 0x334155));
        addUI(this.add.text(400, 572, 'P1: WASD  |  P2: Arrow Keys  |  Two Independent Phaser Cameras Following One Shared World', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5));

        //  Assign camera visibility cleanly
        this.cam1.ignore(this.uiObjs);
        this.cam2.ignore(this.uiObjs);
        this.uiCam.ignore(this.worldObjs);

        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.cursors = this.input.keyboard.createCursorKeys();
        this.p1Manual = false;
        this.p2Manual = false;
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        if (this.wasd.W.isDown || this.wasd.A.isDown || this.wasd.S.isDown || this.wasd.D.isDown)
        {
            this.p1Manual = true;
        }
        if (this.cursors.up.isDown || this.cursors.down.isDown || this.cursors.left.isDown || this.cursors.right.isDown)
        {
            this.p2Manual = true;
        }

        //  P1 movement (upper viewport)
        if (this.p1Manual)
        {
            if (this.wasd.D.isDown) this.p1.x += 300 * dt;
            if (this.wasd.A.isDown) this.p1.x -= 220 * dt;
            if (this.wasd.W.isDown) this.p1.y -= 180 * dt;
            if (this.wasd.S.isDown) this.p1.y += 180 * dt;
        }
        else
        {
            this.p1.x += 235 * dt;
            this.p1.y = 205 + Math.sin(t * 1.9) * 32;
        }

        //  P2 movement (lower viewport — faster pace through a different sector)
        if (this.p2Manual)
        {
            if (this.cursors.right.isDown) this.p2.x += 300 * dt;
            if (this.cursors.left.isDown) this.p2.x -= 220 * dt;
            if (this.cursors.up.isDown) this.p2.y -= 180 * dt;
            if (this.cursors.down.isDown) this.p2.y += 180 * dt;
        }
        else
        {
            this.p2.x += 315 * dt;
            this.p2.y = 315 + Math.cos(t * 2.3) * 32;
        }

        //  Loop track seamlessly
        if (this.p1.x > this.worldW - 60) this.p1.x = 80;
        if (this.p1.x < 60) this.p1.x = 60;
        if (this.p2.x > this.worldW - 60) this.p2.x = 80;
        if (this.p2.x < 60) this.p2.x = 60;

        this.p1.y = Phaser.Math.Clamp(this.p1.y, 168, 352);
        this.p2.y = Phaser.Math.Clamp(this.p2.y, 168, 352);

        this.p1Tag.setPosition(this.p1.x, this.p1.y - 38);
        this.p2Tag.setPosition(this.p2.x, this.p2.y - 38);

        this.p1Hud.setText(`P1 CAMERA  |  X: ${String(Math.floor(this.p1.x)).padStart(4, '0')}`);
        this.p2Hud.setText(`P2 CAMERA  |  X: ${String(Math.floor(this.p2.x)).padStart(4, '0')}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1120',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
