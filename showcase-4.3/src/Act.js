import { BAR, MUSIC_OFFSET } from './config.js';

//  One part of the show. An act is given the bar it starts on, and everything in it is timed
//  in bars from there, so it stays with the music.
export class Act
{
    constructor (show, start, end)
    {
        this.show = show;
        this.scene = show;
        this.start = start;
        this.end = end;
        this.cues = [];
        this.cueIndex = 0;
        this.active = false;
        this.layer = null;
    }

    //  Called once, before the show starts: make anything which is slow to make.
    build ()
    {
    }

    //  Runs a function when the act reaches a bar. A bar can be a fraction: 2.5 is the third beat of the third bar.
    at (bar, fn)
    {
        this.cues.push({ bar, fn });

        return this;
    }

    //  Types a line of code between two bars of the act.
    type (text, from, to, onDone)
    {
        this.show.code.type(text, this.seconds(from), this.seconds(to), onDone);
    }

    //  The time of a bar of this act on the show's clock, in seconds.
    seconds (bar)
    {
        return MUSIC_OFFSET + (this.start + bar) * BAR;
    }

    begin ()
    {
        this.active = true;
        this.cueIndex = 0;
        this.cues = [];

        if (!this.layer)
        {
            this.layer = this.scene.add.layer();
        }

        this.layer.setVisible(true);
        this.enter();

        //  The cues are set in enter, so that an act can be played again.
        this.cues.sort((a, b) => a.bar - b.bar);
    }

    //  Draws what the act made in build for a few frames, out of sight, so that its shaders
    //  are compiled and its textures are on the GPU before it is needed.
    warm ()
    {
    }

    finish ()
    {
        this.active = false;
        this.exit();

        if (this.layer)
        {
            this.layer.setVisible(false);
        }
    }

    tick (bar, delta)
    {
        while (this.cueIndex < this.cues.length && this.cues[this.cueIndex].bar <= bar)
        {
            this.cues[this.cueIndex++].fn();
        }

        this.update(bar, delta);
    }

    enter ()
    {
    }

    update ()
    {
    }

    exit ()
    {
    }
}
