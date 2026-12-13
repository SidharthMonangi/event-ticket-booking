import type { Request, Response } from 'express';
import { currentCaller } from '../auth/authenticate.js';
import { parseBody } from '../shared/http/validate.js';
import { bookTicketsSchema } from './booking-schemas.js';
import type { BookingService } from './booking-service.js';

/** HTTP adapter for bookings: validates requests, calls the service, shapes responses. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const { tickets } = parseBody(bookTicketsSchema, req.body);
    const { userId } = currentCaller(req);
    const booking = await this.bookingService.book(userId, String(req.params.id), tickets);
    res.status(201).json({ booking });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookingService.cancel(currentCaller(req).userId, String(req.params.id));
    res.json({ booking });
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    const bookings = await this.bookingService.listMine(currentCaller(req).userId);
    res.json({ bookings });
  };
}
