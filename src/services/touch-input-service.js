import { inject, bindable } from 'aurelia-framework';
import { EventAggregator } from 'aurelia-event-aggregator';

@inject(EventAggregator)
export class TouchInputService {

    constructor(eventAggregator) {
        this.ea = eventAggregator;
        this.touchEvent = {
            'startX': null,
            'startY': null,
            'endX': null,
            'endY': null,
        };
    }

    onTouchStart(event) {
        this.touchEvent.startX = event.touches[0].clientX;
        this.touchEvent.startY = event.touches[0].clientY;
    }

    onTouchEnd(event) {
        this.touchEvent.endX = event.changedTouches[0].clientX;
        this.touchEvent.endY = event.changedTouches[0].clientY;
        this.handleSwipe();
    }

    handleSwipe() {
        let thresHold = 50;
        let startX = this.touchEvent.startX;
        let startY = this.touchEvent.startY;
        let dX = this.touchEvent.endX - this.touchEvent.startX;
        let dY = this.touchEvent.endY - this.touchEvent.startY;
        // todo richting kan ook bepaald worden met dY/dX -> rico?
        let vertical = (Math.abs(dX) < Math.abs(dY));
        let horizontal = (Math.abs(dX) > Math.abs(dY));
        let left = (dX < -thresHold && Math.abs(dY) < thresHold);
        let right = (dX > thresHold && Math.abs(dY) < thresHold);
        let up = (dY < -thresHold && Math.abs(dX) < thresHold);
        let down = (dY > thresHold && Math.abs(dX) < thresHold);
        if (vertical) {
            if (up) {
                this.ea.publish('keyPressed', "up");
            }
            if (down) {
                this.ea.publish('keyPressed', "down");
            }
        }
        if (horizontal) {
            if (left) {
                this.ea.publish('keyPressed', "left");
            }
            if (right) {
                this.ea.publish('keyPressed', "right");
            }
        }
    }

}
