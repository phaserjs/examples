//  A retro highscore name entry, as three Scenes: a Starfield behind everything, the Highscore table,
//  and an InputPanel that the table launches. Pick letters with the mouse, the cursor keys (then Enter
//  or Space), or by typing them. RUB deletes a letter and END submits the name. The panel never touches
//  the table: it emits 'updateName' and 'submitName', and the Highscore Scene listens for them.

class InputPanel extends Phaser.Scene
{
    constructor ()
    {
        super({ key: 'InputPanel', active: false });

        this.chars = [
            [ 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J' ],
            [ 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T' ],
            [ 'U', 'V', 'W', 'X', 'Y', 'Z', '.', '-', '<', '>' ]
        ];

        this.cursor = new Phaser.Math.Vector2();

        this.text;
        this.block;

        this.name = '';
        this.charLimit = 3;
    }

    init ()
    {
        //  The same Scene instance is used every time it's launched, so reset what it holds
        this.cursor.set(0, 0);
        this.name = '';
    }

    create ()
    {
        const text = this.add.bitmapText(130, 50, 'arcade', 'ABCDEFGHIJ\n\nKLMNOPQRST\n\nUVWXYZ.-');

        text.setLetterSpacing(20);
        text.setInteractive();

        this.add.image(text.x + 430, text.y + 148, 'rub');
        this.add.image(text.x + 482, text.y + 148, 'end');

        this.block = this.add.image(text.x - 10, text.y - 2, 'block').setOrigin(0);

        this.text = text;

        //  Stop the arrow keys and space from scrolling the web page the game is in
        this.input.keyboard.addCapture('LEFT,RIGHT,UP,DOWN,SPACE');

        this.input.keyboard.on('keyup-LEFT', this.moveLeft, this);
        this.input.keyboard.on('keyup-RIGHT', this.moveRight, this);
        this.input.keyboard.on('keyup-UP', this.moveUp, this);
        this.input.keyboard.on('keyup-DOWN', this.moveDown, this);
        this.input.keyboard.on('keyup-ENTER', this.pressKey, this);
        this.input.keyboard.on('keyup-SPACE', this.pressKey, this);
        this.input.keyboard.on('keyup', this.anyKey, this);

        text.on('pointermove', this.moveBlock, this);
        text.on('pointerup', this.pressKey, this);

        this.tweens.add({
            targets: this.block,
            alpha: 0.2,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            duration: 350
        });
    }

    moveBlock (pointer, x, y)
    {
        const cx = Phaser.Math.Clamp(Phaser.Math.Snap.Floor(x, 52, 0, true), 0, 9);
        const cy = Phaser.Math.Clamp(Phaser.Math.Snap.Floor(y, 64, 0, true), 0, 2);

        this.cursor.set(cx, cy);

        this.block.x = this.text.x - 10 + (cx * 52);
        this.block.y = this.text.y - 2 + (cy * 64);
    }

    moveLeft ()
    {
        if (this.cursor.x > 0)
        {
            this.cursor.x--;
            this.block.x -= 52;
        }
        else
        {
            this.cursor.x = 9;
            this.block.x += 52 * 9;
        }
    }

    moveRight ()
    {
        if (this.cursor.x < 9)
        {
            this.cursor.x++;
            this.block.x += 52;
        }
        else
        {
            this.cursor.x = 0;
            this.block.x -= 52 * 9;
        }
    }

    moveUp ()
    {
        if (this.cursor.y > 0)
        {
            this.cursor.y--;
            this.block.y -= 64;
        }
        else
        {
            this.cursor.y = 2;
            this.block.y += 64 * 2;
        }
    }

    moveDown ()
    {
        if (this.cursor.y < 2)
        {
            this.cursor.y++;
            this.block.y += 64;
        }
        else
        {
            this.cursor.y = 0;
            this.block.y -= 64 * 2;
        }
    }

    anyKey (event)
    {
        //  Only allow A-Z . and -, plus Backspace and Delete to rub out a letter

        const key = event.key.toUpperCase();

        if (key === '.')
        {
            this.cursor.set(6, 2);
            this.pressKey();
        }
        else if (key === '-')
        {
            this.cursor.set(7, 2);
            this.pressKey();
        }
        else if (key === 'BACKSPACE' || key === 'DELETE')
        {
            this.cursor.set(8, 2);
            this.pressKey();
        }
        else if (key.length === 1 && key >= 'A' && key <= 'Z')
        {
            const code = key.charCodeAt(0) - 65;

            const y = Math.floor(code / 10);
            const x = code - (y * 10);

            this.cursor.set(x, y);
            this.pressKey();
        }
    }

    pressKey ()
    {
        const x = this.cursor.x;
        const y = this.cursor.y;
        const char = this.chars[y][x];
        const nameLength = this.name.length;

        this.block.x = this.text.x - 10 + (x * 52);
        this.block.y = this.text.y - 2 + (y * 64);

        if (char === '>')
        {
            //  END: submit the name, if there is one
            if (nameLength > 0)
            {
                this.events.emit('submitName', this.name);
            }
        }
        else if (char === '<')
        {
            //  RUB: delete the last letter
            if (nameLength > 0)
            {
                this.name = this.name.slice(0, -1);

                this.events.emit('updateName', this.name);
            }
        }
        else if (nameLength < this.charLimit)
        {
            //  Add the letter
            this.name += char;

            this.events.emit('updateName', this.name);
        }
    }
}

class Starfield extends Phaser.Scene
{
    constructor ()
    {
        super({ key: 'Starfield', active: true });

        this.stars = [];

        this.distance = 300;
        this.speed = 250;

        this.max = 500;
        this.xx = [];
        this.yy = [];
        this.zz = [];
    }

    preload ()
    {
        this.load.image('star', 'assets/demoscene/star4.png');
    }

    create ()
    {
        const blitter = this.add.blitter(0, 0, 'star');

        for (let i = 0; i < this.max; i++)
        {
            this.xx[i] = Math.floor(Math.random() * 800) - 400;
            this.yy[i] = Math.floor(Math.random() * 600) - 300;
            this.zz[i] = Math.floor(Math.random() * 1700) - 100;

            const perspective = this.distance / (this.distance - this.zz[i]);
            const x = 400 + this.xx[i] * perspective;
            const y = 300 + this.yy[i] * perspective;

            this.stars.push(blitter.create(x, y));
        }
    }

    update (time, delta)
    {
        for (let i = 0; i < this.max; i++)
        {
            const perspective = this.distance / (this.distance - this.zz[i]);
            const x = 400 + this.xx[i] * perspective;
            const y = 300 + this.yy[i] * perspective;

            this.zz[i] += this.speed * (delta / 1000);

            if (this.zz[i] > 300)
            {
                this.zz[i] -= 600;
            }

            const bob = this.stars[i];

            bob.x = x;
            bob.y = y;
        }
    }
}

class Highscore extends Phaser.Scene
{
    constructor ()
    {
        super({ key: 'Highscore', active: true });

        this.playerText;
    }

    preload ()
    {
        this.load.image('block', 'assets/input/block.png');
        this.load.image('rub', 'assets/input/rub.png');
        this.load.image('end', 'assets/input/end.png');

        this.load.bitmapFont('arcade', 'assets/fonts/bitmap/arcade.png', 'assets/fonts/bitmap/arcade.xml');
    }

    create ()
    {
        this.add.bitmapText(100, 260, 'arcade', 'RANK  SCORE   NAME').setTint(0xff00ff);
        this.add.bitmapText(100, 310, 'arcade', '1ST   50000').setTint(0xff0000);

        this.playerText = this.add.bitmapText(580, 310, 'arcade', '').setTint(0xff0000);

        this.scene.launch('InputPanel');

        const panel = this.scene.get('InputPanel');

        //  Listen to events from the Input Panel scene
        panel.events.on('updateName', this.updateName, this);
        panel.events.once('submitName', this.submitName, this);
    }

    submitName ()
    {
        const panel = this.scene.get('InputPanel');

        //  Stopping a Scene leaves the listeners on its event emitter, so remove ours first
        panel.events.off('updateName', this.updateName, this);

        this.scene.stop('InputPanel');

        this.add.bitmapText(100, 360, 'arcade', '2ND   40000    ANT').setTint(0xff8200);
        this.add.bitmapText(100, 410, 'arcade', '3RD   30000    .-.').setTint(0xffff00);
        this.add.bitmapText(100, 460, 'arcade', '4TH   20000    BOB').setTint(0x00ff00);
        this.add.bitmapText(100, 510, 'arcade', '5TH   10000    ZIK').setTint(0x00bfff);
    }

    updateName (name)
    {
        this.playerText.setText(name);
    }
}

const config = {
    type: Phaser.AUTO,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    pixelArt: true,
    scene: [ Starfield, Highscore, InputPanel ]
};

const game = new Phaser.Game(config);
