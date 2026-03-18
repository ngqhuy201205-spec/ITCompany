const User = require("../models/user.model")
const bcrypt = require("bcryptjs")

class AuthService{

    async register(data){

        const {name,email,password,department} = data

        const existUser = await User.findOne({email})

        if(existUser){
            throw new Error("Email already exists")
        }

        const hashedPassword = await bcrypt.hash(password,10)

        const user = await User.create({
            name,
            email,
            password:hashedPassword,
            department
        })

        return user
    }

    async login(data){

        const {email,password} = data

        const user = await User.findOne({email})

        if(!user){
            throw new Error("User not found")
        }

        const isMatch = await bcrypt.compare(password,user.password)

        if(!isMatch){
            throw new Error("Wrong password")
        }

        return user
    }

}

module.exports = new AuthService()