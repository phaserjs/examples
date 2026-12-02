class Example extends Phaser.Scene
{
    init (data)
    {
        this.restarts = (data && data.restarts) || 0;
    }

    create ()
    {
        this.add.text(400, 34, 'Event Cleanup on Scene Shutdown (Preventing Duplicate Listeners)', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.pings = 0;

        this.panel = this.add.rectangle(400, 260, 560, 230, 0x132238, 0.92).setStrokeStyle(3, 0x55ccff);

        this.info = this.add.text(400, 260, '', {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#e8f6ff',
            align: 'center',
            lineSpacing: 12
        }).setOrigin(0.5);

        //  Attach a listener to the persistent game-wide EventEmitter
        const onGlobalPing = () =>
        {
            this.pings++;
            this.refresh();
        };

        this.game.events.on('custom-ping', onGlobalPing);

        //  CRITICAL BEST PRACTICE: always remove global listeners on Scene shutdown!
        this.events.once('shutdown', () =>
        {
            this.game.events.off('custom-ping', onGlobalPing);
        });

        const pingBtn = this.add.text(260, 460, 'Emit Global Ping', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#256d45',
            padding: { x: 20, y: 12 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        pingBtn.on('pointerdown', () =>
        {
            this.game.events.emit('custom-ping');
        });

        const restartBtn = this.add.text(540, 460, 'Restart Scene', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#254e82',
            padding: { x: 20, y: 12 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        restartBtn.on('pointerdown', () =>
        {
            this.scene.restart({ restarts: this.restarts + 1 });
        });

        //  Emit one sample ping immediately
        this.game.events.emit('custom-ping');
        this.refresh();
    }

    refresh ()
    {
        const listenerCount = this.game.events.listenerCount('custom-ping');
        this.info.setText(
            `Scene Restarts:           ${this.restarts}\n` +
            `Global Pings Received:    ${this.pings}\n` +
            `Active 'custom-ping' Listeners: ${listenerCount}\n\n` +
            `Because shutdown removes the listener cleanly,\nrestarting NEVER leaks duplicate callbacks!`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1424',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
