class Example extends Phaser.Scene
{
    create ()
    {
        this.add.text(400, 30, 'Procedural CanvasTexture: Glows, Gradients & Patterns', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  1. Procedural soft radial glow particle texture
        const glowTex = this.textures.createCanvas('soft-glow', 128, 128);
        const gCtx = glowTex.getContext();
        const rad = gCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
        rad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        rad.addColorStop(0.35, 'rgba(80, 220, 255, 0.85)');
        rad.addColorStop(1, 'rgba(20, 80, 255, 0)');
        gCtx.fillStyle = rad;
        gCtx.fillRect(0, 0, 128, 128);
        glowTex.refresh();

        //  2. Procedural metallic bevel button texture
        const btnTex = this.textures.createCanvas('bevel-card', 180, 120);
        const bCtx = btnTex.getContext();
        const lin = bCtx.createLinearGradient(0, 0, 0, 120);
        lin.addColorStop(0, '#ff9f43');
        lin.addColorStop(0.5, '#ee5253');
        lin.addColorStop(1, '#5f27cd');
        bCtx.fillStyle = lin;
        bCtx.fillRect(0, 0, 180, 120);
        bCtx.strokeStyle = '#ffffff';
        bCtx.lineWidth = 6;
        bCtx.strokeRect(3, 3, 174, 114);
        btnTex.refresh();

        //  3. Procedural striped hazard tile texture
        const stripeTex = this.textures.createCanvas('hazard-tile', 64, 64);
        const sCtx = stripeTex.getContext();
        sCtx.fillStyle = '#facc15';
        sCtx.fillRect(0, 0, 64, 64);
        sCtx.fillStyle = '#1e293b';
        sCtx.beginPath();
        sCtx.moveTo(0, 0); sCtx.lineTo(32, 0); sCtx.lineTo(0, 32); sCtx.closePath(); sCtx.fill();
        sCtx.beginPath();
        sCtx.moveTo(64, 0); sCtx.lineTo(64, 32); sCtx.lineTo(32, 64); sCtx.lineTo(0, 64); sCtx.closePath(); sCtx.fill();
        stripeTex.refresh();

        //  Showcase all three generated textures directly on Sprites & TileSprites!
        this.glows = [];
        for (let i = 0; i < 6; i++)
        {
            const s = this.add.sprite(160 + (i % 3) * 38, 255 + Math.floor(i / 3) * 44, 'soft-glow')
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(Phaser.Display.Color.HSVToRGB(i / 6, 0.8, 1).color);
            this.glows.push(s);
        }
        this.add.text(198, 410, 'Radial Gradient\nSoft Glow Sprites', { fontFamily: 'Arial', fontSize: '15px', color: '#aaddff', align: 'center' }).setOrigin(0.5);

        this.card = this.add.sprite(435, 280, 'bevel-card');
        this.add.text(435, 410, 'Linear Gradient\nUI Card Texture', { fontFamily: 'Arial', fontSize: '15px', color: '#ffccaa', align: 'center' }).setOrigin(0.5);

        this.hazard = this.add.tileSprite(660, 280, 140, 140, 'hazard-tile');
        this.add.text(660, 410, 'Seamless Canvas\nTileSprite Pattern', { fontFamily: 'Arial', fontSize: '15px', color: '#ffee88', align: 'center' }).setOrigin(0.5);

        this.add.text(400, 540, 'Zero external image files loaded — all textures generated via textures.createCanvas()!', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);
    }

    update (time)
    {
        this.card.rotation = Math.sin(time * 0.002) * 0.14;
        this.hazard.tilePositionX += 1.2;

        this.glows.forEach((g, i) =>
        {
            g.setScale(0.75 + Math.sin(time * 0.004 + i) * 0.25);
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f1624',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
