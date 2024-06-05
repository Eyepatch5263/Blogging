const express = require("express")
const dotenv = require('dotenv')
dotenv.config()
const PORT = 8080
const app = express()
const mongoose = require("mongoose")
const UserRoute = require('./routes/AuthUser')
const cookieParser = require('cookie-parser')
const bodyParser = require("body-parser")
const cors = require('cors')
const admin = require("firebase-admin")
const serviceAccount = require('./mern-blogs-b15a6-firebase-adminsdk-fav7q-56e26ad2ef.json',assert={type:"json"}) 
const uploadRoute=require('./routes/imageRoute')


admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});


mongoose.connect(process.env.MONGO_DB_URI, { autoIndex: true })

    .then(() => { console.log("Mongodb connected Successfully") })


app.use(cors())
app.use(express.urlencoded({ extended: false }))
app.use(express.json())
app.use(cookieParser())
// app.use(express.static(__dirname,'./public'))


app.use('/api/auth', UserRoute)
app.use('/',uploadRoute)

app.listen(PORT, () => { console.log(`Listening to the PORT ${PORT}`) })