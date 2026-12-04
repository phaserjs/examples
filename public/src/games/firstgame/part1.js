class Example extends Phaser.Scene
{
    frameCount = 0;
    loopText;

    preload ()
    {
        //  Part 1 sets up the core Phaser.Game config and Scene lifecycle methods.
    }

    create ()
    {
        const g = this.add.graphics();
        g.fillStyle(0x162136, 1);
        g.fillRoundedRect(80, 96, 640, 408, 12);
        g.lineStyle(2, 0x38bdf8, 0.85);
        g.strokeRoundedRect(80, 96, 640, 408, 12);

        this.add.text(400, 142, 'Making Your First Phaser 4 Game', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.text(400, 182, 'Part 1: Phaser.Game Config & Scene Lifecycle Skeleton', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.text(400, 294, [
            '✓  new Phaser.Game({ type: Phaser.AUTO, width: 800, height: 600 })',
            '✓  preload ()  — ready to queue images & spritesheets',
            '✓  create ()   — scene initialized cleanly',
            '✓  update ()   — running every animation frame'
        ], {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#86efac',
            lineSpacing: 16
        }).setOrigin(0.5);

        this.loopText = this.add.text(400, 444, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#7dd3fc'
        }).setOrigin(0.5);
    }

    update (time)
    {
        this.frameCount++;
        this.loopText.setText(`update() active  |  frame: ${this.frameCount}  |  elapsed: ${(time / 1000).toFixed(1)}s`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
