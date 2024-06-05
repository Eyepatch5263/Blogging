import { Navigate } from "react-router-dom"
import { useAuthContext } from "../context/AuthContext"
import { createContext, useState } from "react"
import BlogEditor from "../components/BlogEditor"
import PublishForm from "../components/PublishForm"

export const EditorContext=createContext()

const Editor=()=>{

    const BlogStructure={
        title:"",
        banner:"",
        content:"",
        author:{personal_info:{}},
        tags:[],
        des:[]
    }

    const {authUser:{token},setAuthUser}=useAuthContext()
    const [editor,setEditor]=useState("editor")
    const [blog,setBlog]=useState(BlogStructure)
    const [textEditor,setTextEditor]=useState({isReady:false})
return(
    <EditorContext.Provider value={{blog,setBlog,editor,setEditor, textEditor,setTextEditor}}>
        {
        token===null?<Navigate to={'/signup'}/>:editor==="editor"?<BlogEditor/>:<PublishForm/>
        }
    </EditorContext.Provider>
)
}

export default Editor