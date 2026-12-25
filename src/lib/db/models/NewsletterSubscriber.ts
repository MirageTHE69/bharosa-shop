import mongoose, { Schema, models, model } from 'mongoose';

export interface NewsletterSubscriberDoc extends mongoose.Document {
  email: string;
  source: string;
  createdAt: Date;
  updatedAt: Date;
}

const subscriberSchema = new Schema<NewsletterSubscriberDoc>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    source: { type: String, default: 'footer' },
  },
  { timestamps: true }
);

export const NewsletterSubscriber =
  models.NewsletterSubscriber || model<NewsletterSubscriberDoc>('NewsletterSubscriber', subscriberSchema);
