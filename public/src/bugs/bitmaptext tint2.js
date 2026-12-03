//  BitmapText and DynamicBitmapText should use the secondary tint, set with `setTint2`,
//  in the two-color tint modes, and DynamicBitmapText should use its tint mode.
//  Each row has a BitmapText on the left and a DynamicBitmapText on the right.
//  Top row: MULTIPLY_ADD, with a black tint and a red secondary tint. Both should be red.
//  Before the fix, the secondary tint was ignored, so both were black.
//  Bottom row: FILL, with a green tint. Both should be flat green.
//  Before the fix, the DynamicBitmapText ignored its tint mode, so it was shaded.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.bitmapFont('desyrel', 'assets/fonts/bitmap/desyrel.png', 'assets/fonts/bitmap/desyrel.xml');
    }

    create ()
    {
        const addRow = (y, label, mode, tint, tint2) =>
        {
            this.add.text(40, y - 30, label, { fontSize: '18px' });

            const texts = [
                this.add.bitmapText(40, y, 'desyrel', 'Static', 64),
                this.add.dynamicBitmapText(440, y, 'desyrel', 'Dynamic', 64)
            ];

            texts.forEach(text =>
            {
                text.setTintMode(mode).setTint(tint);

                if (tint2 !== undefined)
                {
                    text.setTint2(tint2);
                }
            });
        };

        addRow(80, 'MULTIPLY_ADD, black tint, red tint2', Phaser.TintModes.MULTIPLY_ADD, 0x000000, 0xff3030);
        addRow(280, 'FILL, green tint', Phaser.TintModes.FILL, 0x30ff30);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 450,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
