const bcryptjs = require('bcrypt')
const User = require('../Schema/User')
const { generateUsername } = require('../utils/generateUsername');
const { formatDataToSent } = require('../utils/formatDataToSentSignup');
const { getAuth } = require('firebase-admin/auth')

const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/; // regex for email
const passwordRegex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{6,20}$/; // regex for password


const SignUpUser = async (req, res) => {
    try {
        const { name, email, password } = req.body
        if (name.length < 3) return res.status(403).json({ error: "Name must be 3 letters long" })
        if (!email.length) return res.status(403).json({ error: "Email is required" })
        if (!emailRegex.test(email)) return res.status(403).json({ error: "Email is Invalid" })
        if (!passwordRegex.test(password)) return res.status(403).json({ error: "Password should be 6 to 20 letters long and should contain alpha-numeric" })

        const salt = await bcryptjs.genSalt(10)
        const hashedPassword = await bcryptjs.hash(password, salt)

        const usernameGenerated = await generateUsername(email)
        const user = await User.create({
            personal_info: {
                name,
                username: usernameGenerated,
                email,
                password: hashedPassword
            }
        })
        return res.status(200).json(formatDataToSent(user))

    } catch (error) {
        if (error.code == 11000) return res.status(500).json({ error: "Email Already Exist" })
        console.log(error)
        res.status(500).json({ error })
    }

}

const SigninUser = async (req, res) => {
    try {
        const { email, password } = req.body
        const user = await User.findOne({ "personal_info.email": email })
        if (!user) {
            return res.status(404).json({ error: "User does not exist" })
        }
        if (!user.google_auth) {
            const isMatch = await bcryptjs.compare(password, user.personal_info.password)
            if (!isMatch) {
                return res.status(403).json({ error: "Password is incorrect" })
            }
            if (user && isMatch) {
                return res.status(200).json(formatDataToSent(user))
            }
        }
        else {
            return res.status(403).json({ error: "Account is already created with google login instead" })
        }


    }
    catch (error) {
        console.log(error)
        res.status(500).json({ error: "Internal server error" })
    }
}

const GoogleAuth = async (req, res) => {
    try {
        const { token } = req.body
        const decodedUser = await getAuth().verifyIdToken(token)
        const { email, name, picture } = decodedUser
        let user = await User.findOne({ "personal_info.email": email }).select("personal_info.name personal_info.username personal_info.profile_img google_auth").then((u) => { return u || null }).catch((e) => { return res.status(500).json({ error: e.message }) })

        console.log(user)
        //login

        if (user && !user.google_auth) {
            console.log(user)
            return res.status(403).json({ error: "Email already exists, please login with password" })
        }
        else if (user && user.google_auth) {
            return res.status(200).json(formatDataToSent(user))
        }
        else if (!user) {
            //signup
            const username = await generateUsername(email)
            const user2 = await User.create({
                personal_info: { name: name, email, profile_img: picture, username },
                google_auth: true
            })

            user = user2
            return res.status(200).json(formatDataToSent(user))

        }

    } catch (error) {
        console.log(error)
        res.json({ error: error.message })
    }



    // getAuth().verifyIdToken(token).then(async(decodedUser)=>{
    //     const {email,name,picture}=decodedUser
    //     picture=picture.replace('s96-c',"s384-c")
    //     let user=await User.findOne({"personal_info.email":"email"}).select("personal_info.name personal_info.username personal_info.profile_img google_auth").then((u)=>{return u||null})
    //     .catch((e)=>{return res.status(500).json({error:e.message})})

    //     console.log(email)
    //     //login
    //     if(user){
    //         //by default google auth is false, so let's say if user have already signed up with some email his google_auth field would be false means the user have signed with his email and password and the email already exist so he won't be able to sign up with google auth now
    //         if(!user.google_auth){
    //             return res.status(403).json({error:"Email already exists, please login with password"})
    //         }
    //         else{
    //             //signup
    //             const username=await generateUsername(email)
    //             user=  User.create({
    //                 personal_info:{name:name,email,profile_img:picture,username},
    //                 google_auth:true
    //             })
    //             await user.save((u)=>{
    //                 user=u
    //             })
    //             .catch(err=>{return res.status(500).json({error:err.message})})
    //         }
    //     }
    //     return res.status(200).json(formatDataToSent(user))
    // })
    // .catch(err=>{return res.status(500).json({error:"Failed to authenticate with google"})})

}

module.exports = { SignUpUser, SigninUser, GoogleAuth }