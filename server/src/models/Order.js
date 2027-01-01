import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    returnRequest: {
      type: new mongoose.Schema(
        {
          status: {
            type: String,
            enum: ['requested'],
            required: true,
          },
          reason: {
            type: String,
            required: true,
            trim: true,
          },
          requestedAt: {
            type: Date,
            required: true,
          },
        },
        { _id: false }
      ),
      default: undefined,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: [(val) => val.length > 0, 'Order must contain at least one item'],
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    subtotal: { type: Number, min: 0, default: 0 },
    discount: { type: Number, min: 0, default: 0 },
    deliveryFee: { type: Number, min: 0, default: 0 },
    coupon: { type: String, default: '' },
    cancelledAt: { type: Date },
    status: {
      type: String,
      enum: ['placed', 'cancelled'],
      default: 'placed',
    },
    shippingAddress: {
      fullName: { type: String, trim: true, default: '' },
      line1: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);
