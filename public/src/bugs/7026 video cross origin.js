//  #7026: A video loaded from another domain, without a crossOrigin setting.
//  WebGL can't use the frames of a video from another domain unless it was loaded with CORS,
//  so the browser throws a SecurityError. The Video now catches it, stops, logs a warning in
//  the console and emits the 'error' event, which is shown here.
//  To fix it, call this.load.setCORS('anonymous') before loading the video, and load it from
//  a server which allows CORS for the domain of the page.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setBaseURL('https://cdn.phaserfiles.com/v410');
        this.load.video('pumpkins', 'assets/video/pumpkins.mp4', true);
    }

    create ()
    {
        const info = this.add.text(10, 10, 'Playing a video from another domain, without CORS ...', { font: '16px Courier', fill: '#ffffff', wordWrap: { width: 780 } }).setDepth(1);

        const video = this.add.video(0, 0, 'pumpkins').setOrigin(0, 0);

        video.on('error', (video, error) =>
        {
            info.setText([
                'The video emitted an error:',
                '',
                `${error.name}: ${error.message}`,
                '',
                'See the warning in the console.'
            ]);
        });

        video.on('play', () =>
        {
            info.setText('The video is playing, so the server allowed it');
        });

        video.play(true);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
