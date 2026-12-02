class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Phaser.Math.Linear() — Comparing Lerp Follow Speeds', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.lanes = [
            { y: 175, factor: 0.22, color: 0x55ff99, label: 'Snappy (t = 0.22)' },
            { y: 310, factor: 0.08, color: 0x55ccff, label: 'Smooth (t = 0.08)' },
            { y: 445, factor: 0.025, color: 0xff9944, label: 'Heavy (t = 0.025)' }
        ];

        for (const lane of this.lanes)
        {
            this.add.line(400, lane.y, 0, 0, 620, 0, 0x445577, 0.5).setLineWidth(2);
            lane.sprite = this.add.sprite(200, lane.y, 'orb').setScale(1.9).setTint(lane.color);
            this.add.text(90, lane.y - 34, lane.label, {
                fontFamily: 'monospace',
                fontSize: '15px',
                color: '#ffffff'
            });
        }

        this.targetX = 620;
        this.targetLine = this.add.line(0, 0, 620, 125, 620, 495, 0xffee55, 0.75).setOrigin(0).setLineWidth(2);
        this.manual = false;

        this.input.on('pointermove', (pointer) =>
        {
            this.manual = true;
            this.targetX = Phaser.Math.Clamp(pointer.x, 90, 710);
        });

        this.add.text(400, 555, 'Move pointer left & right — each orb updates x = Phaser.Math.Linear(x, targetX, t)', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }

    update (time)
    {
        if (!this.manual)
        {
            //  Alternating step targets every 1.4 seconds so the exponential ease curves are clear
            this.targetX = Math.floor(time / 1400) % 2 === 0 ? 660 : 140;
        }

        this.targetLine.setTo(this.targetX, 125, this.targetX, 495);

        for (const lane of this.lanes)
        {
            lane.sprite.x = Phaser.Math.Linear(lane.sprite.x, this.targetX, lane.factor);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
