import { model, Schema } from "mongoose";
import bcrypt from "bcrypt";

const userSchema = new Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
        unique: true
    },
    phone: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true,
        minLength: [3, 'Min 3 chars'],
        maxLength: [10, 'Max 10 chars'],
        select: false
    },
    isAdmin: {
        type: Boolean,
        required: true,
        default: false
    },
    // Theatre owners (partners) can add theatres and manage their shows.
    // Granted by an admin; members who only book tickets have neither flag.
    isOwner: {
        type: Boolean,
        default: false
    }
}
, { timestamps: true });

userSchema.pre('save', async function () {
    const user = this;
    // Only hash when the password was set or changed; otherwise saving a user
    // for any other edit would re-hash the existing hash.
    if (!user.isModified('password')) {
        return;
    }
    const salt = await bcrypt.genSaltSync(10);
    const hashedPassword = await bcrypt.hash(user.password, salt);
    user.password = hashedPassword;
});

// userSchema.post('save', function (next) {
//     const user = this;
//     console.log('Post hook');
//     console.log(user);
//     next();
// });

const User = model('user', userSchema);

export default User;