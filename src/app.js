import { inject, bindable } from 'aurelia-framework';
import { EventAggregator } from 'aurelia-event-aggregator';
import { KeyInputService } from 'services/key-input-service';

@inject(EventAggregator, KeyInputService)
export class App {

    constructor(eventAggregator, keyInputService) {
        this.ea = eventAggregator;
        this.ks = keyInputService;

        this.listen2keys = false;
        // this.ea.subscribe('game', response => {
        //     switch (response.type) {
        //         case 'start':
        //             this.listen2keys = true;
        //             break;
        //         case 'win':
        //             this.listen2keys = false;
        //             break;
        //         default:
        //     }
        // });
        this.message = 'Gopix War';
    }

}
