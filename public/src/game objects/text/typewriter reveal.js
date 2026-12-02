class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'RPG Typewriter Text Reveal', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.image(155, 260, 'monsters', 'hero-mage').setScale(1.1);

        //  Dialogue panel
        this.add.rectangle(465, 290, 520, 210, 0x0c182a, 0.9).setStrokeStyle(3, 0x66bbff);

        this.speaker = this.add.text(230, 204, 'ARCHMAGE LYRA', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffdd66'
        });

        this.bodyText = this.add.text(230, 238, '', {
            fontFamily: 'Georgia',
            fontSize: '20px',
            color: '#eef6ff',
            lineSpacing: 8,
            wordWrap: { width: 470 }
        });

        this.cursor = this.add.text(695, 366, '▼', {
            fontFamily: 'Arial',
            fontSize: '18px',
            color: '#66ddff'
        }).setVisible(false);

        this.tweens.add({
            targets: this.cursor,
            y: 374,
            duration: 450,
            yoyo: true,
            repeat: -1
        });

        this.lines = [
            'Welcome to Phaser 4! Typewriter dialogue reveals text character by character using a repeating TimeEvent.',
            'Click anywhere while typing to finish the line instantly, or click again after completion to advance to the next message.'
        ];
        this.lineIndex = 0;

        this.add.text(400, 535, 'Click anywhere to skip typing or advance to the next dialogue line', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);

        this.startTyping(this.lines[0]);

        this.input.on('pointerdown', () =>
        {
            if (this.typingEvent && this.typingEvent.getRepeatCount() > 0)
            {
                //  Instant skip to full line
                this.typingEvent.remove(false);
                this.bodyText.setText(this.fullLine);
                this.cursor.setVisible(true);
            }
            else
            {
                this.lineIndex = (this.lineIndex + 1) % this.lines.length;
                this.startTyping(this.lines[this.lineIndex]);
            }
        });
    }

    startTyping (message)
    {
        if (this.typingEvent)
        {
            this.typingEvent.remove(false);
        }

        this.fullLine = message;
        this.charIndex = 0;
        this.bodyText.setText('');
        this.cursor.setVisible(false);

        this.typingEvent = this.time.addEvent({
            delay: 28,
            repeat: message.length - 1,
            callback: () =>
            {
                this.charIndex++;
                this.bodyText.setText(this.fullLine.slice(0, this.charIndex));

                if (this.charIndex >= this.fullLine.length)
                {
                    this.cursor.setVisible(true);
                }
            }
        });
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
