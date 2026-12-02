class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('spaceman', 'assets/sprites/exocet_spaceman.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Phaser 4 Built-In Sprite Filters', {
            fontFamily: 'Arial',
            fontSize: '26px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  1. Glow filter (external so glow radiates outside sprite bounds)
        const glowSprite = this.add.sprite(160, 190, 'spaceman').setScale(0.75);
        glowSprite.enableFilters();
        this.glow = glowSprite.filters.external.addGlow(0x33ddff, 4, 0, 1, false, 10);
        this.addLabel(160, 285, 'External Glow');

        //  2. Shadow filter
        const shadowSprite = this.add.sprite(400, 190, 'spaceman').setScale(0.75);
        shadowSprite.enableFilters();
        shadowSprite.filters.external.addShadow(-4, 6, 0.06, 1, 0x000000, 8, 1);
        this.addLabel(400, 285, 'External Shadow');

        //  3. Pixelate filter
        const pixelSprite = this.add.sprite(640, 190, 'spaceman').setScale(0.75);
        pixelSprite.enableFilters();
        this.pixelate = pixelSprite.filters.internal.addPixelate(6);
        this.addLabel(640, 285, 'Internal Pixelate');

        //  4. Blur filter
        const blurSprite = this.add.sprite(160, 420, 'spaceman').setScale(0.75);
        blurSprite.enableFilters();
        blurSprite.filters.external.addBlur(1, 2, 2, 1.2);
        this.addLabel(160, 515, 'External Blur');

        //  5. ColorMatrix filter (animated hue rotation)
        const colorSprite = this.add.sprite(400, 420, 'spaceman').setScale(0.75);
        colorSprite.enableFilters();
        this.colorFilter = colorSprite.filters.internal.addColorMatrix();
        this.addLabel(400, 515, 'ColorMatrix Hue');

        //  6. ColorMatrix grayscale + Glow stacked together
        const comboSprite = this.add.sprite(640, 420, 'spaceman').setScale(0.75);
        comboSprite.enableFilters();
        comboSprite.filters.internal.addColorMatrix().colorMatrix.grayscale(1);
        comboSprite.filters.external.addGlow(0xffaa22, 3, 0, 1, false, 10);
        this.addLabel(640, 515, 'Grayscale + Gold Glow');
    }

    addLabel (x, y, text)
    {
        this.add.text(x, y, text, {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#d8e8ff'
        }).setOrigin(0.5);
    }

    update (time)
    {
        this.glow.outerStrength = 3 + Math.sin(time * 0.004) * 2;
        this.pixelate.amount = 3 + Math.round((Math.sin(time * 0.0025) + 1) * 4);
        this.colorFilter.colorMatrix.hue(time * 0.08);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#140c24',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
