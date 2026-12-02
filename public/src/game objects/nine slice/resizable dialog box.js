class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('ui', 'assets/ui/nine-slice.png', 'assets/ui/nine-slice.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'NineSlice Resizable RPG Dialog Box', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.image(400, 220, 'monsters', 'hero-mage').setScale(1.1);

        //  NineSlice panel using PopupBackground400 with 32px borders
        this.panel = this.add.nineslice(400, 415, 'ui', 'PopupBackground400', 540, 150, 32, 32, 32, 32);

        this.dialogText = this.add.text(400, 415, '', {
            fontFamily: 'Arial',
            fontSize: '19px',
            color: '#ffffff',
            stroke: '#102038',
            strokeThickness: 3,
            align: 'center',
            wordWrap: { width: 460 }
        }).setOrigin(0.5);

        this.messages = [
            { w: 380, h: 110, text: 'Greetings, traveler!' },
            { w: 560, h: 155, text: 'NineSlice panels stretch cleanly to any width or height while keeping their corners sharp and undistorted.' },
            { w: 660, h: 190, text: 'Try clicking anywhere to cycle between short quips, medium quests, and long lore entries — the box tweens its width and height automatically!' }
        ];

        this.msgIdx = 1;
        this.showMessage(this.msgIdx, false);

        this.input.on('pointerdown', () =>
        {
            this.msgIdx = (this.msgIdx + 1) % this.messages.length;
            this.showMessage(this.msgIdx, true);
        });

        this.add.text(400, 565, 'Click anywhere to smoothly resize the NineSlice dialog box', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#d8eeff'
        }).setOrigin(0.5);
    }

    showMessage (index, animate)
    {
        const msg = this.messages[index];

        this.dialogText.setWordWrapWidth(msg.w - 72);
        this.dialogText.setText(msg.text);

        if (animate)
        {
            this.tweens.add({
                targets: this.panel,
                width: msg.w,
                height: msg.h,
                duration: 280,
                ease: 'Back.easeOut'
            });
        }
        else
        {
            this.panel.setSize(msg.w, msg.h);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101828',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
