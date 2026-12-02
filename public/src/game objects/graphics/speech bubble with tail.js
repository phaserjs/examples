class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.image('spaceman', 'assets/sprites/exocet_spaceman.png');
        this.load.image('elephant', 'assets/sprites/elephant.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Procedural Graphics Speech Bubbles with Pointer Tail', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#1b2838'
        }).setOrigin(0.5);

        this.add.sprite(170, 445, 'spaceman').setScale(0.95);
        this.add.sprite(630, 455, 'elephant').setScale(1.4).setFlipX(true);

        this.drawSpeechBubble(70, 120, 320, 145, 165, 345, 'Phaser Graphics makes crisp speech bubbles with rounded corners, borders, and a tail pointing right at the speaker!');
        this.drawSpeechBubble(415, 165, 315, 130, 615, 375, 'Even better: you can wrap this into a reusable helper for any character dialog!');
    }

    drawSpeechBubble (x, y, width, height, tailX, tailY, quote)
    {
        const radius = 18;
        const g = this.add.graphics();

        //  Drop shadow
        g.fillStyle(0x000000, 0.2);
        g.fillRoundedRect(x + 6, y + 6, width, height, radius);

        //  Bubble background & border
        g.fillStyle(0xffffff, 1);
        g.lineStyle(4, 0x26384d, 1);
        g.fillRoundedRect(x, y, width, height, radius);
        g.strokeRoundedRect(x, y, width, height, radius);

        //  Speech bubble pointer triangle
        const baseMidX = Phaser.Math.Clamp(tailX, x + 48, x + width - 48);
        const p1x = baseMidX - 18;
        const p1y = y + height - 2;
        const p2x = baseMidX + 18;
        const p2y = y + height - 2;

        g.fillStyle(0xffffff, 1);
        g.fillTriangle(p1x, p1y, p2x, p2y, tailX, tailY);

        g.lineStyle(4, 0x26384d, 1);
        g.lineBetween(p1x, p1y + 2, tailX, tailY);
        g.lineBetween(p2x, p2y + 2, tailX, tailY);

        //  Clean up seam inside the bubble edge
        g.lineStyle(6, 0xffffff, 1);
        g.lineBetween(p1x + 3, p1y, p2x - 3, p2y);

        //  Centered quote text inside the bubble
        this.add.text(x + width / 2, y + height / 2, quote, {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#1b2838',
            align: 'center',
            wordWrap: { width: width - 36 }
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#87ceeb',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
