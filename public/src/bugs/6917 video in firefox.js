//  #6917: Videos not showing in Firefox with WebGL.
//  This plays an MP4 and a WebM video side by side, muted so they can autoplay. Every half a second
//  it reads a pixel from the middle of one of the videos, as it was drawn to the canvas, and counts how
//  many different colors it has seen, so you can tell if the frames of the video are being drawn.
//  The browser and renderer are shown at the top.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.video('mp4', 'assets/video/underwater.mp4', true);
        this.load.video('webm', 'assets/video/astronaut.webm', true);
    }

    create ()
    {
        this.videos = [
            this.makeVideo('mp4', 20),
            this.makeVideo('webm', 420)
        ];

        const renderer = (this.game.renderer.type === Phaser.WEBGL) ? 'WebGL' : 'Canvas';

        this.add.text(10, 10, `${navigator.userAgent}\nRenderer: ${renderer}`, { font: '14px Courier', fill: '#ffffff', wordWrap: { width: 780 } });

        this.status = this.add.text(10, 420, '', { font: '16px Courier', fill: '#00ff00' });

        this.time.addEvent({ delay: 500, loop: true, callback: this.sample, callbackScope: this });
    }

    makeVideo (key, x)
    {
        const video = this.add.video(x, 80, key).setOrigin(0, 0);

        video.play(true);

        video.once('play', () =>
        {
            video.setDisplaySize(360, 300);
        });

        video.colors = new Set();

        return video;
    }

    sample ()
    {
        //  Only one snapshot can be taken each frame, so sample one video at a time
        this.next = (this.next === 0) ? 1 : 0;

        const target = this.videos[this.next];

        this.game.renderer.snapshotPixel(target.x + 180, target.y + 150, color =>
        {
            target.colors.add(color.color32);
        });

        this.status.setText(this.videos.map(video =>
        {
            return `${video.getVideoKey()}: playing ${video.isPlaying()}, time ${video.getCurrentTime().toFixed(1)}s, colors seen ${video.colors.size}`;
        }));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
