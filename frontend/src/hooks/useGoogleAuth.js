import toast from "react-hot-toast"
import { authWithGoogle } from "../common/firebase"

const useGoogleAuth=()=>{
    const googleAuth=async(token)=>{
        try {
        // console.log(token)
        const res=await fetch("http://localhost:8080/api/auth/google-auth",{
            method:'POST',
            headers:{
                
                "Content-Type":"application/json"
            },
            body:JSON.stringify({token})
        })
        const data=await res.json()
        console.log(data)
        sessionStorage.setItem("user",JSON.stringify(data))
        if(data.error){
            throw new Error(data.error)
        }
        return res.json()

        } catch (error) {
            toast.error(error.message)
        }
    }
    return {googleAuth}
}

export default useGoogleAuth